<?php

namespace App\Features\Company;

use App\Features\Activity\ActivityService;
use App\Features\Contact\ContactService;
use App\Features\Logs\LogsService;
use App\Features\Support\Db;
use App\Libraries\Idempotency;

/**
 * Port dari features/company/service.rs + controller.rs.
 * create: idempotency + sync kontak + status default 'active'.
 * companies_search: hanya kolom name (paritas Rust).
 * delete: HARD, kontak di-orphan (paritas Rust).
 */
class CompanyService
{
    public static function list(): array
    {
        $rows = Db::conn()->table('companies')->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function findOrFail(string $id): array
    {
        $row = Db::conn()->table('companies')->where('id', $id)->get()->getRowArray();
        if (! is_array($row)) {
            throw new \RuntimeException('Company not found');
        }

        return self::map($row);
    }

    /** @return list<array> */
    public static function search(string $query): array
    {
        $rows = Db::conn()->table('companies')
            ->like('name', $query)->get()->getResultArray();

        return array_map([self::class, 'map'], $rows);
    }

    public static function contact(?string $id): ?array
    {
        return ContactService::find($id);
    }

    public static function create(array $input, ?string $idempotencyKey): array
    {
        return Idempotency::remember('company', $idempotencyKey, static function () use ($input) {
            $db = Db::conn();
            $id = Db::uuid();

            $emailId = ContactService::sync(null, $input['email'] ?? null, 'Email');
            $phoneId = ContactService::sync(null, $input['phone'] ?? null, 'Phone');
            $faxId   = ContactService::sync(null, $input['fax'] ?? null, 'Fax');

            $now = Db::now();
            $db->table('companies')->insert([
                'id'               => $id,
                'code'             => $input['code'] ?? null,
                'name'             => $input['name'],
                'full_address'     => $input['fullAddress'] ?? null,
                'email_contact_id' => $emailId,
                'phone_contact_id' => $phoneId,
                'fax_contact_id'   => $faxId,
                'website'          => $input['website'] ?? null,
                'industry'         => $input['industry'] ?? null,
                'city'             => $input['city'] ?? null,
                'province'         => $input['province'] ?? null,
                'country'          => $input['country'] ?? null,
                'postal_code'      => $input['postalCode'] ?? null,
                'legal_entity'     => $input['legalEntity'] ?? null,
                'founded_year'     => $input['foundedYear'] ?? null,
                'employees_count'  => $input['employeesCount'] ?? null,
                'status'           => $input['status'] ?? 'active',
                'description'      => $input['description'] ?? null,
                'logo'             => $input['logo'] ?? null,
                'tax_id'           => $input['taxId'] ?? null,
                'created_at'       => $now,
                'updated_at'       => $now,
            ]);

            $company = self::findOrFail($id);
            ActivityService::logCreate(
                ['id' => $id, 'type' => 'Company'],
                $company['name']
            );
            LogsService::log("Created Company: '{$company['name']}'");

            return $company;
        });
    }

    public static function update(string $id, array $input): array
    {
        $db  = Db::conn();
        $old = $db->table('companies')->where('id', $id)->get()->getRowArray();
        if (! is_array($old)) {
            throw new \RuntimeException('Company not found');
        }

        $data = [];
        $cols = [
            'code' => 'code', 'name' => 'name', 'fullAddress' => 'full_address',
            'website' => 'website', 'industry' => 'industry', 'city' => 'city',
            'province' => 'province', 'country' => 'country', 'postalCode' => 'postal_code',
            'legalEntity' => 'legal_entity', 'foundedYear' => 'founded_year',
            'employeesCount' => 'employees_count', 'status' => 'status',
            'description' => 'description', 'logo' => 'logo', 'taxId' => 'tax_id',
        ];
        foreach ($cols as $in => $col) {
            if (array_key_exists($in, $input) && $input[$in] !== null) {
                $data[$col] = $input[$in];
            }
        }
        foreach (['email' => 'Email', 'phone' => 'Phone', 'fax' => 'Fax'] as $in => $type) {
            if (array_key_exists($in, $input)) {
                $col        = $in . '_contact_id';
                $data[$col] = ContactService::sync($old[$col], $input[$in], $type);
            }
        }
        $data['updated_at'] = Db::now();
        $db->table('companies')->where('id', $id)->update($data);

        $company = self::findOrFail($id);
        ActivityService::logUpdate(
            ['id' => $id, 'type' => 'Company'],
            $company['name'],
            implode(', ', ActivityService::track($old, array_merge($old, $data), array_keys($data)))
        );
        LogsService::log("Updated Company: '{$company['name']}'");

        return $company;
    }

    public static function delete(string $id): bool
    {
        $deleted = Db::conn()->table('companies')->where('id', $id)->delete()
            && Db::conn()->affectedRows() > 0;
        if ($deleted) {
            LogsService::log("Deleted Company: id={$id}");
        }

        return (bool) $deleted;
    }

    public static function map(array $r): array
    {
        return [
            'id'              => $r['id'],
            'code'            => $r['code'],
            'name'            => $r['name'],
            'fullAddress'     => $r['full_address'],
            'emailContactId'  => $r['email_contact_id'],
            'phoneContactId'  => $r['phone_contact_id'],
            'faxContactId'    => $r['fax_contact_id'],
            'website'         => $r['website'],
            'industry'        => $r['industry'],
            'city'            => $r['city'],
            'province'        => $r['province'],
            'country'         => $r['country'],
            'postalCode'      => $r['postal_code'],
            'legalEntity'     => $r['legal_entity'],
            'foundedYear'     => $r['founded_year'] !== null ? (int) $r['founded_year'] : null,
            'employeesCount'  => $r['employees_count'] !== null ? (int) $r['employees_count'] : null,
            'status'          => $r['status'],
            'description'     => $r['description'],
            'logo'            => $r['logo'],
            'taxId'           => $r['tax_id'],
            'createdAt'       => $r['created_at'] ?? null,
            'updatedAt'       => $r['updated_at'] ?? null,
        ];
    }
}
