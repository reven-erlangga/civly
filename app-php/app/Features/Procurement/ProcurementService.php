<?php

namespace App\Features\Procurement;

use App\Features\Activity\ActivityService;
use App\Features\Contact\ContactService;
use App\Features\Logs\LogsService;
use App\Features\Support\Db;
use App\Libraries\Idempotency;
use App\Libraries\MlpWeights;
use Ramsey\Uuid\Uuid as RamseyUuid;

/**
 * Port dari features/procurement/service.rs + mod.rs.
 * - resolve_admin selalu local superadmin (paritas: auth dihapus di Rust).
 * - Partial unique (client_id, name) non-deleted ditegakkan di app.
 * - Priority: input atau prediksi MLP; train inline best-effort (Rust: async spawn).
 */
class ProcurementService
{
    // ── katalog ──────────────────────────────────────────────────────
    public static function clientTypes(): array
    {
        $rows = Db::conn()->table('client_types')->orderBy('name', 'ASC')->get()->getResultArray();

        return array_map(static fn ($r) => [
            'id' => $r['id'], 'name' => $r['name'],
            'description' => $r['description'], 'createdAt' => $r['created_at'] ?? null,
        ], $rows);
    }

    public static function createClientType(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();
        $db->table('client_types')->insert([
            'id' => $id, 'name' => $input['name'],
            'description' => $input['description'] ?? null, 'created_at' => Db::now(),
        ]);
        $r = $db->table('client_types')->where('id', $id)->get()->getRowArray();

        return ['id' => $r['id'], 'name' => $r['name'], 'description' => $r['description'], 'createdAt' => $r['created_at'] ?? null];
    }

    public static function clients(): array
    {
        $rows = Db::conn()->table('clients')->orderBy('name', 'ASC')->get()->getResultArray();

        return array_map([self::class, 'mapClient'], $rows);
    }

    public static function clientDetail(string $id): array
    {
        $row = Db::conn()->table('clients')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Client not found');
        }

        return self::mapClient($row);
    }

    public static function createClient(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();
        $db->table('clients')->insert([
            'id' => $id, 'name' => $input['name'],
            'client_type_id' => $input['clientTypeId'] ?? null, 'created_at' => Db::now(),
        ]);

        return self::clientDetail($id);
    }

    public static function procurementTypes(): array
    {
        $rows = Db::conn()->table('procurement_types')->orderBy('name', 'ASC')->get()->getResultArray();

        return array_map(static fn ($r) => [
            'id' => $r['id'], 'name' => $r['name'], 'codePrefix' => $r['code_prefix'],
            'description' => $r['description'], 'createdAt' => $r['created_at'] ?? null,
        ], $rows);
    }

    public static function createProcurementType(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();
        $db->table('procurement_types')->insert([
            'id' => $id, 'name' => $input['name'], 'code_prefix' => $input['codePrefix'],
            'description' => $input['description'] ?? null, 'created_at' => Db::now(),
        ]);
        $r = $db->table('procurement_types')->where('id', $id)->get()->getRowArray();

        return ['id' => $r['id'], 'name' => $r['name'], 'codePrefix' => $r['code_prefix'], 'description' => $r['description'], 'createdAt' => $r['created_at'] ?? null];
    }

    public static function procurementForms(): array
    {
        $rows = Db::conn()->table('procurement_forms')->orderBy('name', 'ASC')->get()->getResultArray();

        return array_map([self::class, 'mapForm'], $rows);
    }

    public static function createProcurementForm(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();
        $db->table('procurement_forms')->insert([
            'id' => $id, 'name' => $input['name'],
            'procurement_type_id' => $input['procurementTypeId'],
            'schema' => Db::jenc($input['schema'] ?? []), 'created_at' => Db::now(),
        ]);

        return self::mapForm($db->table('procurement_forms')->where('id', $id)->get()->getRowArray());
    }

    // ── officers ─────────────────────────────────────────────────────
    /** @return list<array> */
    public static function officers(): array
    {
        $rows = Db::conn()->table('officers')->get()->getResultArray();

        return array_map([self::class, 'mapOfficer'], $rows);
    }

    public static function officerDetail(string $id): array
    {
        $row = Db::conn()->table('officers')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Officer not found');
        }

        return self::mapOfficer($row);
    }

    public static function contact(?string $id): ?array
    {
        return ContactService::find($id);
    }

    public static function createOfficer(array $input): array
    {
        $db = Db::conn();
        $id = Db::uuid();

        $emailId = ContactService::sync(null, $input['email'] ?? null, 'Email');
        $phoneId = ContactService::sync(null, $input['phone'] ?? null, 'Phone');
        $nipId   = self::syncIdentifier(null, $input['nip'] ?? null);

        $db->table('officers')->insert([
            'id' => $id, 'name' => $input['name'], 'title' => $input['title'] ?? null,
            'division' => $input['division'] ?? null, 'email_contact_id' => $emailId,
            'phone_contact_id' => $phoneId, 'nip_identifier_id' => $nipId,
            'created_at' => Db::now(),
        ]);

        $officer = self::officerDetail($id);
        ActivityService::logCreate(['id' => $id, 'type' => 'Officer'], $officer['name']);
        LogsService::log("Officer created: {$officer['name']}");

        return $officer;
    }

    /** @return ?string identifier id (censor NIP ala Rust) */
    public static function syncIdentifier(?string $existingId, ?string $value): ?string
    {
        $value = $value !== null ? trim($value) : null;
        $db    = Db::conn();
        if ($existingId === null && ($value === null || $value === '')) {
            return null;
        }
        if ($existingId !== null && ($value === null || $value === '')) {
            $db->table('identifiers')->where('id', $existingId)->delete();

            return null;
        }
        $stripped = str_replace([' ', '-'], '', (string) $value);
        $len      = strlen($stripped);
        $censored = $len > 8
            ? substr($stripped, 0, 4) . '********' . substr($stripped, -4)
            : ($len > 4
                ? substr($stripped, 0, 2) . '********' . substr($stripped, -2)
                : str_repeat('*', $len));
        if ($existingId !== null) {
            $db->table('identifiers')->where('id', $existingId)->update([
                'censored' => $censored, 'encrypted' => null, 'type' => 'employee_identity',
            ]);

            return $existingId;
        }
        $id = Db::uuid();
        $db->table('identifiers')->insert([
            'id' => $id, 'censored' => $censored, 'encrypted' => null,
            'type' => 'employee_identity', 'created_at' => Db::now(),
        ]);

        return $id;
    }

    // ── procurements ─────────────────────────────────────────────────
    /** @return list<array> */
    public static function list(): array
    {
        $rows = Db::conn()->table('procurements')
            ->where('deleted_at', null)->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function detail(string $id): array
    {
        $row = Db::conn()->table('procurements')->where('id', $id)->get()->getRowArray();
        if (! is_array($row) || $row['deleted_at'] !== null) {
            throw new \RuntimeException('Procurement not found');
        }

        return self::map($row);
    }

    public static function generateCode(?string $procurementTypeId): string
    {
        $prefix = 'PRQ';
        if ($procurementTypeId !== null) {
            $t = Db::conn()->table('procurement_types')->where('id', $procurementTypeId)->get()->getRowArray();
            if (is_array($t) && ($t['code_prefix'] ?? '') !== '') {
                $prefix = $t['code_prefix'];
            }
        }
        $rand = strtoupper(substr(str_replace('-', '', RamseyUuid::uuid4()->toString()), 0, 6));

        return "{$prefix}-" . gmdate('Ymd') . "-{$rand}";
    }

    public static function predictPriority(float $budget, int $materialsCount, ?string $deadline): string
    {
        $budgetNorm = min($budget / 10_000_000.0, 1.0);
        $matNorm    = min($materialsCount / 100.0, 1.0);
        $days       = $deadline !== null
            ? (strtotime($deadline) - strtotime(gmdate('Y-m-d'))) / 86400.0
            : 30.0;
        $daysNorm = max(0.0, min($days / 365.0, 1.0));

        [, $cls] = MlpWeights::load()->predict([$budgetNorm, $matNorm, $daysNorm]);

        return ['low', 'medium', 'high'][$cls] ?? 'high';
    }

    public static function trainModel(): void
    {
        try {
            $records = Db::conn()->table('procurements')->where('deleted_at', null)->get()->getResultArray();
            if ($records === []) {
                return;
            }
            $inputs = $targets = [];
            foreach ($records as $rec) {
                $budget  = (float) ($rec['budget'] ?? 0);
                $mats    = Db::jdec($rec['materials'], []);
                $bNorm   = min($budget / 10_000_000.0, 1.0);
                $mNorm   = min(count($mats) / 100.0, 1.0);
                $deadline = $rec['deadline'] ?? null;
                $created  = $rec['created_at'] ?? Db::now();
                $days = $deadline !== null
                    ? (strtotime($deadline) - strtotime($created)) / 86400.0
                    : 30.0;
                $dNorm    = max(0.0, min($days / 365.0, 1.0));
                $inputs[] = [$bNorm, $mNorm, $dNorm];
                $targets[] = ['low' => 0, 'medium' => 1, 'high' => 2][strtolower((string) $rec['priority'])] ?? 0;
            }
            $model = MlpWeights::load();
            $model->train($inputs, $targets, 50, 0.1);
            $model->save();
        } catch (\Throwable) {
        }
    }

    public static function create(array $input, ?string $idempotencyKey): array
    {
        return Idempotency::remember('procurement', $idempotencyKey, static function () use ($input) {
            $db = Db::conn();
            $id = Db::uuid();

            $clientId = $input['clientId'] ?? null;
            if ($clientId !== null) {
                $exists = $db->query(
                    'SELECT COUNT(*) AS c FROM procurements WHERE (client_id = ? OR (client_id IS NULL AND ? IS NULL)) AND name = ? AND deleted_at IS NULL',
                    [$clientId, $clientId, $input['name']]
                )->getRowArray()['c'] ?? 0;
                if ((int) $exists > 0) {
                    throw new \RuntimeException('Procurement with this name already exists for the client');
                }
            }

            $code = self::generateCode($input['procurementTypeId'] ?? null);

            $materials = array_map([self::class, 'mapMaterialIn'], $input['materials'] ?? []);
            $upIds     = $input['upcomingEventIds'] ?? [];
            $adminIds  = $input['administrationDocumentIds'] ?? [];
            $milestones = array_map([self::class, 'mapMilestoneIn'], $input['milestones'] ?? []);

            $officerId = $input['officerId'] ?? null;
            if (isset($input['officerName'])) {
                $off = self::createOfficer([
                    'name' => $input['officerName'] ?? '', 'title' => $input['officerTitle'] ?? null,
                    'division' => null, 'email' => $input['officerEmail'] ?? null,
                    'phone' => $input['officerPhone'] ?? null, 'nip' => null,
                ]);
                $officerId = $off['id'];
            }

            $priority = isset($input['priority'])
                ? strtolower((string) $input['priority'])
                : self::predictPriority((float) $input['budget'], count($materials), $input['deadline'] ?? null);

            $now = Db::now();
            $db->table('procurements')->insert([
                'id' => $id, 'code' => $code,
                'service_provider' => $input['serviceProvider'] ?? null,
                'name' => $input['name'], 'description' => $input['description'] ?? null,
                'budget' => $input['budget'], 'deadline' => $input['deadline'] ?? null,
                'start_date' => $input['startDate'] ?? null,
                'status' => isset($input['status']) ? strtolower((string) $input['status']) : 'draft',
                'materials' => Db::jenc($materials),
                'upcoming_event_ids' => Db::jenc(array_values($upIds)),
                'administration_document_ids' => Db::jenc(array_values($adminIds)),
                'milestones' => Db::jenc($milestones),
                'priority' => $priority,
                'category' => $input['category'] ?? null,
                'currency' => $input['currency'] ?? null,
                'location' => $input['location'] ?? null,
                'progress' => $input['progress'] ?? null,
                'officer_id' => $officerId, 'client_id' => $clientId,
                'procurement_type_id' => $input['procurementTypeId'] ?? null,
                'procurement_form_id' => $input['procurementFormId'] ?? null,
                'settings' => Db::jenc($input['settings'] ?? []),
                'notes' => $input['notes'] ?? null,
                'deleted_at' => null, 'created_at' => $now, 'updated_at' => $now,
            ]);

            $proc = self::detail($id);
            self::trainModel();
            ActivityService::logCreate(
                ['id' => $id, 'type' => 'Procurement', 'procurementId' => $id],
                "{$proc['name']} ({$proc['code']})"
            );
            LogsService::log("Procurement created: {$proc['name']}");

            return $proc;
        });
    }

    public static function update(string $id, array $input): array
    {
        $db  = Db::conn();
        $old = $db->table('procurements')->where('id', $id)->get()->getRowArray();
        if (! is_array($old) || $old['deleted_at'] !== null) {
            throw new \RuntimeException('Procurement not found');
        }

        if (array_key_exists('name', $input) && $input['name'] !== null && $input['name'] !== $old['name']) {
            $exists = $db->query(
                'SELECT COUNT(*) AS c FROM procurements WHERE id <> ? AND (client_id = ? OR (client_id IS NULL AND ? IS NULL)) AND name = ? AND deleted_at IS NULL',
                [$id, $old['client_id'], $old['client_id'], $input['name']]
            )->getRowArray()['c'] ?? 0;
            if ((int) $exists > 0) {
                throw new \RuntimeException('Procurement with this name already exists for the client');
            }
        }

        $changes = ActivityService::track($old, array_merge($old, $input), []);
        $data    = [];
        $keep    = [
            'serviceProvider' => 'service_provider', 'name' => 'name',
            'description' => 'description', 'budget' => 'budget', 'deadline' => 'deadline',
            'startDate' => 'start_date', 'status' => 'status', 'category' => 'category',
            'currency' => 'currency', 'location' => 'location', 'progress' => 'progress',
            'procurementTypeId' => 'procurement_type_id', 'procurementFormId' => 'procurement_form_id',
            'notes' => 'notes',
        ];
        foreach ($keep as $in => $col) {
            if (array_key_exists($in, $input) && $input[$in] !== null) {
                $data[$col] = $in === 'status' ? strtolower((string) $input[$in]) : $input[$in];
            }
        }
        if (array_key_exists('materials', $input) && $input['materials'] !== null) {
            $data['materials'] = Db::jenc(array_map([self::class, 'mapMaterialIn'], $input['materials']));
        }
        if (array_key_exists('milestones', $input) && $input['milestones'] !== null) {
            $data['milestones'] = Db::jenc(array_map([self::class, 'mapMilestoneIn'], $input['milestones']));
        }
        if (array_key_exists('upcomingEventIds', $input) && $input['upcomingEventIds'] !== null) {
            $data['upcoming_event_ids'] = Db::jenc(array_values($input['upcomingEventIds']));
        }
        if (array_key_exists('administrationDocumentIds', $input) && $input['administrationDocumentIds'] !== null) {
            $data['administration_document_ids'] = Db::jenc(array_values($input['administrationDocumentIds']));
        }
        if (array_key_exists('settings', $input) && $input['settings'] !== null) {
            $data['settings'] = Db::jenc($input['settings']);
        }
        // officer: nama inline → update existing / create
        if (array_key_exists('officerName', $input)) {
            if (! empty($old['officer_id'])) {
                $o = $db->table('officers')->where('id', $old['officer_id'])->get()->getRowArray();
                if (is_array($o)) {
                    $upd = [];
                    if (($input['officerName'] ?? null) !== null && $input['officerName'] !== '') {
                        $upd['name'] = $input['officerName'];
                    }
                    if (array_key_exists('officerTitle', $input)) {
                        $upd['title'] = $input['officerTitle'];
                    }
                    if (array_key_exists('officerEmail', $input)) {
                        $upd['email_contact_id'] = ContactService::sync($o['email_contact_id'], $input['officerEmail'], 'Email');
                    }
                    if (array_key_exists('officerPhone', $input)) {
                        $upd['phone_contact_id'] = ContactService::sync($o['phone_contact_id'], $input['officerPhone'], 'Phone');
                    }
                    if ($upd !== []) {
                        $db->table('officers')->where('id', $old['officer_id'])->update($upd);
                    }
                    ActivityService::logUpdate(['id' => $old['officer_id'], 'type' => 'Officer'], $upd['name'] ?? $o['name'], '');
                    LogsService::log('Officer updated: ' . ($upd['name'] ?? $o['name']));
                }
            } else {
                $off = self::createOfficer([
                    'name' => $input['officerName'] ?? '', 'title' => $input['officerTitle'] ?? null,
                    'division' => null, 'email' => $input['officerEmail'] ?? null,
                    'phone' => $input['officerPhone'] ?? null, 'nip' => null,
                ]);
                $data['officer_id'] = $off['id'];
            }
        } elseif (array_key_exists('officerId', $input) && $input['officerId'] !== null) {
            $data['officer_id'] = $input['officerId'];
        }

        $materials = Db::jdec($data['materials'] ?? $old['materials'], []);
        $data['priority'] = array_key_exists('priority', $input) && $input['priority'] !== null
            ? strtolower((string) $input['priority'])
            : self::predictPriority(
                (float) ($data['budget'] ?? $old['budget']),
                count($materials),
                $data['deadline'] ?? $old['deadline']
            );
        $data['updated_at'] = Db::now();
        $db->table('procurements')->where('id', $id)->update($data);

        $proc = self::detail($id);
        self::trainModel();
        $tracked = ActivityService::track(
            $old,
            array_merge($old, $data),
            ['name', 'service_provider', 'description', 'budget', 'deadline', 'status', 'priority', 'officer_id', 'notes']
        );
        ActivityService::logUpdate(
            ['id' => $id, 'type' => 'Procurement', 'procurementId' => $id],
            "{$proc['name']} ({$proc['code']})",
            implode(', ', $tracked)
        );
        LogsService::log("Procurement updated: {$proc['name']}");

        return $proc;
    }

    public static function delete(string $id): array
    {
        $db  = Db::conn();
        $old = $db->table('procurements')->where('id', $id)->get()->getRowArray();
        if (! is_array($old) || $old['deleted_at'] !== null) {
            throw new \RuntimeException('Procurement not found');
        }
        $db->table('procurements')->where('id', $id)->update(['deleted_at' => Db::now(), 'updated_at' => Db::now()]);

        $proc = self::detailSoft($id);
        ActivityService::logDelete(
            ['id' => $id, 'type' => 'Procurement', 'procurementId' => $id],
            "{$proc['name']} ({$proc['code']})"
        );

        return $proc;
    }

    private static function detailSoft(string $id): array
    {
        $row = Db::conn()->table('procurements')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Procurement not found');
        }

        return self::map($row);
    }

    // ── sub-resources ────────────────────────────────────────────────
    private static function requireProcurement(string $pid): void
    {
        $n = Db::conn()->query(
            'SELECT COUNT(*) AS c FROM procurements WHERE id = ? AND deleted_at IS NULL',
            [$pid]
        )->getRowArray()['c'] ?? 0;
        if ((int) $n === 0) {
            throw new \RuntimeException('Procurement not found');
        }
    }

    /** @return list<array> */
    public static function documents(string $pid): array
    {
        self::requireProcurement($pid);
        $rows = Db::conn()->table('procurement_documents')
            ->where('procurement_id', $pid)->orderBy('created_at', 'DESC')->get()->getResultArray();

        return array_map([self::class, 'mapDocument'], $rows);
    }

    public static function addDocument(string $pid, array $input): array
    {
        self::requireProcurement($pid);
        $db = Db::conn();
        $id = Db::uuid();
        $db->table('procurement_documents')->insert([
            'id' => $id, 'procurement_id' => $pid,
            'identity' => $input['identity'] ?? null, 'url' => $input['url'],
            'meta' => Db::jenc($input['meta'] ?? []),
            'is_pinned' => 0, 'share_token' => null,
            'updated_at' => null, 'created_at' => Db::now(),
        ]);
        $doc = self::mapDocument($db->table('procurement_documents')->where('id', $id)->get()->getRowArray());
        ActivityService::logCreate(
            ['id' => $id, 'type' => 'ProcurementDocument', 'procurementId' => $pid],
            $doc['documentName'] ?? 'document'
        );

        return $doc;
    }

    public static function deleteDocument(string $id): bool
    {
        $db  = Db::conn();
        $old = $db->table('procurement_documents')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Document not found');
        }
        // best-effort hapus file ImageKit (paritas Rust)
        if (! empty($old['identity'])) {
            try {
                (new \App\Libraries\ImageKitClient())->delete($old['identity']);
            } catch (\Throwable) {
            }
        }
        $db->table('procurement_documents')->where('id', $id)->delete();
        $meta = Db::jdec($old['meta'], []);
        ActivityService::logDelete(
            ['id' => $id, 'type' => 'ProcurementDocument', 'procurementId' => $old['procurement_id']],
            $meta['file_name'] ?? 'document'
        );

        return true;
    }

    /** @return list<array> */
    public static function milestones(string $pid): array
    {
        self::requireProcurement($pid);
        $rows = Db::conn()->table('procurement_milestones')
            ->where('procurement_id', $pid)->orderBy('target_date', 'ASC')->orderBy('created_at', 'ASC')
            ->get()->getResultArray();

        return array_map([self::class, 'mapMilestone'], $rows);
    }

    public static function addMilestone(string $pid, array $input): array
    {
        self::requireProcurement($pid);
        $db = Db::conn();
        $id = Db::uuid();
        $db->table('procurement_milestones')->insert([
            'id' => $id, 'procurement_id' => $pid, 'name' => $input['name'],
            'description' => $input['description'] ?? null,
            'target_date' => $input['targetDate'] ?? null,
            'actual_date' => $input['actualDate'] ?? null,
            'progress' => $input['progress'] ?? null,
            'status' => $input['status'] ?? 'pending',
            'created_at' => Db::now(), 'updated_at' => Db::now(),
        ]);
        $ms = self::mapMilestone($db->table('procurement_milestones')->where('id', $id)->get()->getRowArray());
        ActivityService::logCreate(['id' => $id, 'type' => 'ProcurementMilestone', 'procurementId' => $pid], $ms['name']);

        return $ms;
    }

    public static function updateMilestone(string $id, array $input): array
    {
        $db  = Db::conn();
        $old = $db->table('procurement_milestones')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Milestone not found');
        }
        $data = [];
        if (array_key_exists('name', $input) && $input['name'] !== null) {
            $data['name'] = $input['name'];
        }
        // Option<Option<>>: Some(v) = set (termasuk null → clear)
        foreach (['description' => 'description', 'targetDate' => 'target_date', 'actualDate' => 'actual_date'] as $in => $col) {
            if (array_key_exists($in, $input)) {
                $data[$col] = $input[$in];
            }
        }
        foreach (['progress' => 'progress', 'status' => 'status'] as $in => $col) {
            if (array_key_exists($in, $input) && $input[$in] !== null) {
                $data[$col] = $input[$in];
            }
        }
        $data['updated_at'] = Db::now();
        $db->table('procurement_milestones')->where('id', $id)->update($data);

        $ms = self::mapMilestone($db->table('procurement_milestones')->where('id', $id)->get()->getRowArray());
        ActivityService::logUpdate(
            ['id' => $id, 'type' => 'ProcurementMilestone', 'procurementId' => $old['procurement_id']],
            $ms['name'],
            implode(', ', ActivityService::track($old, array_merge($old, $data), ['name', 'description', 'target_date', 'actual_date', 'progress', 'status']))
        );

        return $ms;
    }

    public static function deleteMilestone(string $id): bool
    {
        $db  = Db::conn();
        $old = $db->table('procurement_milestones')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Milestone not found');
        }
        $db->table('procurement_milestones')->where('id', $id)->delete();
        ActivityService::logDelete(
            ['id' => $id, 'type' => 'ProcurementMilestone', 'procurementId' => $old['procurement_id']],
            $old['name']
        );

        return true;
    }

    /** @return list<array> */
    public static function assets(string $pid): array
    {
        self::requireProcurement($pid);
        $rows = Db::conn()->table('procurement_assets')
            ->where('procurement_id', $pid)->orderBy('created_at', 'ASC')->get()->getResultArray();

        return array_map([self::class, 'mapAsset'], $rows);
    }

    public static function addAsset(string $pid, array $input): array
    {
        self::requireProcurement($pid);
        $db = Db::conn();
        $id = Db::uuid();
        $db->table('procurement_assets')->insert([
            'id' => $id, 'procurement_id' => $pid, 'asset_name' => $input['assetName'],
            'specification' => $input['specification'] ?? null,
            'quantity' => $input['quantity'] ?? 1, 'unit' => $input['unit'] ?? null,
            'created_at' => Db::now(), 'updated_at' => Db::now(),
        ]);
        $a = self::mapAsset($db->table('procurement_assets')->where('id', $id)->get()->getRowArray());
        ActivityService::logCreate(['id' => $id, 'type' => 'ProcurementAsset', 'procurementId' => $pid], $a['assetName']);

        return $a;
    }

    public static function updateAsset(string $id, array $input): array
    {
        $db  = Db::conn();
        $old = $db->table('procurement_assets')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Asset not found');
        }
        $data = [];
        if (array_key_exists('assetName', $input) && $input['assetName'] !== null) {
            $data['asset_name'] = $input['assetName'];
        }
        foreach (['specification' => 'specification', 'quantity' => 'quantity', 'unit' => 'unit'] as $in => $col) {
            if (array_key_exists($in, $input) && $input[$in] !== null) {
                $data[$col] = $input[$in];
            }
        }
        $data['updated_at'] = Db::now();
        $db->table('procurement_assets')->where('id', $id)->update($data);

        $a = self::mapAsset($db->table('procurement_assets')->where('id', $id)->get()->getRowArray());
        ActivityService::logUpdate(
            ['id' => $id, 'type' => 'ProcurementAsset', 'procurementId' => $old['procurement_id']],
            $a['assetName'],
            implode(', ', ActivityService::track($old, array_merge($old, $data), ['asset_name', 'specification', 'quantity', 'unit']))
        );

        return $a;
    }

    public static function deleteAsset(string $id): bool
    {
        $db  = Db::conn();
        $old = $db->table('procurement_assets')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Asset not found');
        }
        $db->table('procurement_assets')->where('id', $id)->delete();
        ActivityService::logDelete(
            ['id' => $id, 'type' => 'ProcurementAsset', 'procurementId' => $old['procurement_id']],
            $old['asset_name']
        );

        return true;
    }

    // ── mapper ───────────────────────────────────────────────────────
    public static function map(array $r): array
    {
        return [
            'id' => $r['id'], 'code' => $r['code'],
            'serviceProvider' => $r['service_provider'], 'name' => $r['name'],
            'description' => $r['description'],
            'budget' => isset($r['budget']) ? (float) $r['budget'] : 0.0,
            'deadline' => $r['deadline'] ?? null,
            'status' => ucfirst((string) ($r['status'] ?? 'draft')),
            'priority' => ucfirst((string) ($r['priority'] ?? 'low')),
            'startDate' => $r['start_date'] ?? null,
            'category' => $r['category'] ?? null, 'currency' => $r['currency'] ?? null,
            'location' => $r['location'] ?? null,
            'progress' => $r['progress'] !== null ? (int) $r['progress'] : null,
            'officerId' => $r['officer_id'] ?? null,
            'createdAt' => $r['created_at'] ?? null, 'updatedAt' => $r['updated_at'] ?? null,
            'clientId' => $r['client_id'] ?? null,
            'procurementTypeId' => $r['procurement_type_id'] ?? null,
            'procurementFormId' => $r['procurement_form_id'] ?? null,
            'notes' => $r['notes'] ?? null,
            'deletedAt' => $r['deleted_at'] ?? null,
            'materials' => array_values(Db::jdec($r['materials'] ?? null, [])),
            'upcomingEventIds' => array_values(Db::jdec($r['upcoming_event_ids'] ?? null, [])),
            'administrationDocumentIds' => array_values(Db::jdec($r['administration_document_ids'] ?? null, [])),
            'milestones' => array_values(Db::jdec($r['milestones'] ?? null, [])),
            'settings' => Db::jdec($r['settings'] ?? null, []),
        ];
    }

    public static function mapClient(array $r): array
    {
        return ['id' => $r['id'], 'name' => $r['name'], 'clientTypeId' => $r['client_type_id'] ?? null, 'createdAt' => $r['created_at'] ?? null];
    }

    public static function mapForm(array $r): array
    {
        return ['id' => $r['id'], 'name' => $r['name'], 'procurementTypeId' => $r['procurement_type_id'] ?? null, 'schema' => Db::jdec($r['schema'] ?? null, []), 'createdAt' => $r['created_at'] ?? null];
    }

    public static function mapOfficer(array $r): array
    {
        return [
            'id' => $r['id'], 'name' => $r['name'], 'title' => $r['title'] ?? null,
            'division' => $r['division'] ?? null, 'nipIdentifierId' => $r['nip_identifier_id'] ?? null,
            'createdAt' => $r['created_at'] ?? null,
            'emailContactId' => $r['email_contact_id'] ?? null,
            'phoneContactId' => $r['phone_contact_id'] ?? null,
        ];
    }

    public static function mapDocument(array $r): array
    {
        $meta = Db::jdec($r['meta'] ?? null, []);

        return [
            'id' => $r['id'], 'procurementId' => $r['procurement_id'],
            'identity' => $r['identity'] ?? null, 'url' => $r['url'],
            'createdAt' => $r['created_at'] ?? null, 'meta' => $meta,
            'documentName' => $meta['file_name'] ?? null,
            'fileSize' => isset($meta['file_size']) ? (int) $meta['file_size'] : null,
            'mimeType' => $meta['mime_type'] ?? null,
        ];
    }

    public static function mapMilestone(array $r): array
    {
        return [
            'id' => $r['id'], 'procurementId' => $r['procurement_id'], 'name' => $r['name'],
            'description' => $r['description'] ?? null,
            'targetDate' => $r['target_date'] ?? null, 'actualDate' => $r['actual_date'] ?? null,
            'progress' => $r['progress'] !== null ? (int) $r['progress'] : null,
            'status' => $r['status'] ?? null,
            'createdAt' => $r['created_at'] ?? null, 'updatedAt' => $r['updated_at'] ?? null,
        ];
    }

    public static function mapAsset(array $r): array
    {
        return [
            'id' => $r['id'], 'procurementId' => $r['procurement_id'], 'assetName' => $r['asset_name'],
            'specification' => $r['specification'] ?? null,
            'quantity' => $r['quantity'] !== null ? (int) $r['quantity'] : null,
            'unit' => $r['unit'] ?? null,
            'createdAt' => $r['created_at'] ?? null, 'updatedAt' => $r['updated_at'] ?? null,
        ];
    }

    private static function mapMaterialIn(array $m): array
    {
        return ['name' => $m['name'], 'quantity' => (int) $m['quantity'], 'unit' => $m['unit'], 'price' => (float) $m['price']];
    }

    private static function mapMilestoneIn(array $m): array
    {
        return [
            'name' => $m['name'], 'description' => $m['description'] ?? null,
            'targetDate' => $m['targetDate'], 'actualDate' => $m['actualDate'] ?? null,
            'progress' => (int) $m['progress'], 'status' => $m['status'],
        ];
    }
}
