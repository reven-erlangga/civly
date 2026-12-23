<?php

namespace App\GraphQL\Resolvers;

use App\Features\Activity\ActivityService;
use App\Features\Backup\BackupService;
use App\Features\Banner\BannerService;
use App\Features\Company\CompanyService;
use App\Features\Document\DocumentService;
use App\Features\Event\EventService;
use App\Features\Logs\LogsService;
use App\Features\Metrics\MetricsService;
use App\Features\Procurement\ProcurementService;
use App\Features\Search\SearchService;
use App\Features\StickyNote\StickyNoteService;
use App\Features\Trash\TrashService;
use App\Features\Updater\UpdaterService;
use App\Features\Upload\UploadService;
use GraphQL\Error\Error;

/**
 * Dispatcher terpusat Query/Mutation/Subscription/relasi → Service.
 * $ctx = ['admin'=>..., 'idempotencyKey'=>?string, 'fingerprint'=>?string].
 */
class Dispatcher
{
    public static function query(string $field, array $args, mixed $ctx): mixed
    {
        try {
            return match ($field) {
                'activities'               => ActivityService::byEntity($args['entityId'], $args['entityType']),
                'activitiesByProcurement'  => ActivityService::byProcurement($args['procurementId']),
                'allActivities'            => ActivityService::all($args['limit'] ?? 50, $args['offset'] ?? 0),
                'allActivitiesFiltered'    => ActivityService::filtered($args['filter'], $args['limit'] ?? 50, $args['offset'] ?? 0),
                'backups'                  => BackupService::list(),
                'banners'                  => BannerService::list($args['isActive'] ?? null, $args['search'] ?? null),
                'banner'                   => BannerService::findOrFail($args['id']),
                'activeBanners'            => BannerService::active($ctx['fingerprint'] ?? null),
                'companies'                => CompanyService::list(),
                'company'                  => CompanyService::findOrFail($args['id']),
                'companiesSearch'          => CompanyService::search($args['query']),
                'documentsByIds'           => DocumentService::byIds($args['ids']),
                'events'                   => EventService::list($args['month'] ?? null, $args['year'] ?? null),
                'eventsByIds'              => EventService::byIds($args['ids']),
                'logs'                     => LogsService::read(),
                'metrics'                  => MetricsService::read(),
                'clientTypes'              => ProcurementService::clientTypes(),
                'clients'                  => ProcurementService::clients(),
                'procurementTypes'         => ProcurementService::procurementTypes(),
                'procurementForms'         => ProcurementService::procurementForms(),
                'procurements'             => ProcurementService::list(),
                'procurementDetail'        => ProcurementService::detail($args['id']),
                'officers'                 => ProcurementService::officers(),
                'officerDetail'            => ProcurementService::officerDetail($args['id']),
                'procurementDocuments'     => ProcurementService::documents($args['procurementId']),
                'procurementMilestones'    => ProcurementService::milestones($args['procurementId']),
                'procurementAssets'        => ProcurementService::assets($args['procurementId']),
                'procurementActivities'    => ActivityService::byProcurement($args['procurementId']),
                'smartSearch'              => SearchService::smart($args['input']),
                'listAllStickyNotes'       => StickyNoteService::listAll(self::fp($ctx)),
                'listStickyNotes'          => StickyNoteService::list(self::fp($ctx), (int) $args['limit']),
                'trashItems'               => TrashService::items(),
                'releases'                 => UpdaterService::releases(),
                'uploadAuth'               => UploadService::auth(),
                default                    => throw new Error("Unknown query: {$field}"),
            };
        } catch (Error $e) {
            throw $e;
        } catch (\Throwable $e) {
            throw new Error($e->getMessage());
        }
    }

    public static function mutation(string $field, array $args, mixed $ctx): mixed
    {
        try {
            return match ($field) {
                'triggerBackup'              => BackupService::trigger(),
                'restoreBackup'              => BackupService::restore($args['id']),
                'deleteBackup'               => BackupService::delete($args['id']),
                'createBanner'               => BannerService::create($args['input']),
                'updateBanner'               => BannerService::update($args['id'], $args['input']),
                'deleteBanner'               => BannerService::delete($args['id']),
                'toggleBannerActive'         => BannerService::toggle($args['id'], (bool) $args['isActive']),
                'markBannerViewed'           => BannerService::markViewed($args['bannerId'], $ctx['fingerprint'] ?? null),
                'createCompany'              => CompanyService::create($args['companyData'], $ctx['idempotencyKey'] ?? null),
                'updateCompany'              => CompanyService::update($args['id'], $args['companyData']),
                'deleteCompany'              => CompanyService::delete($args['id']),
                'createDocument'             => DocumentService::create($args['input']),
                'createEvent'                => EventService::create($args['input'], $ctx['idempotencyKey'] ?? null),
                'updateEvent'                => EventService::update($args['id'], $args['input']),
                'deleteEvent'                => EventService::delete($args['id']),
                'createClientType'           => ProcurementService::createClientType($args['input']),
                'createClient'               => ProcurementService::createClient($args['input']),
                'createProcurementType'      => ProcurementService::createProcurementType($args['input']),
                'createProcurementForm'      => ProcurementService::createProcurementForm($args['input']),
                'createOfficer'              => ProcurementService::createOfficer($args['input']),
                'createProcurement'          => ProcurementService::create($args['input'], $ctx['idempotencyKey'] ?? null),
                'updateProcurement'          => ProcurementService::update($args['id'], $args['input']),
                'deleteProcurement'          => ProcurementService::delete($args['id']),
                'addProcurementDocument'     => ProcurementService::addDocument($args['procurementId'], $args['input']),
                'deleteProcurementDocument'  => ProcurementService::deleteDocument($args['id']),
                'addProcurementMilestone'    => ProcurementService::addMilestone($args['procurementId'], $args['input']),
                'updateProcurementMilestone' => ProcurementService::updateMilestone($args['id'], $args['input']),
                'deleteProcurementMilestone' => ProcurementService::deleteMilestone($args['id']),
                'addProcurementAsset'        => ProcurementService::addAsset($args['procurementId'], $args['input']),
                'updateProcurementAsset'     => ProcurementService::updateAsset($args['id'], $args['input']),
                'deleteProcurementAsset'     => ProcurementService::deleteAsset($args['id']),
                'createStickyNote'           => StickyNoteService::create($args['input'], self::fp($ctx), $ctx['idempotencyKey'] ?? null),
                'updateStickyNote'           => StickyNoteService::update($args['input'], self::fp($ctx)),
                'deleteStickyNote'           => StickyNoteService::delete($args['id'], self::fp($ctx)),
                'deleteAllStickyNotes'       => StickyNoteService::deleteAll(self::fp($ctx)),
                'restoreFromTrash'           => TrashService::restore($args['id']),
                'permanentlyDelete'          => TrashService::permanent($args['id']),
                'createRelease'              => UpdaterService::createRelease($args['input']),
                'deleteRelease'              => UpdaterService::deleteRelease($args['id']),
                'compressPdf'                => UploadService::compressPdf($args['pdfBase64']),
                'uploadFile'                 => UploadService::uploadFile($args['input']),
                default                      => throw new Error("Unknown mutation: {$field}"),
            };
        } catch (Error $e) {
            throw $e;
        } catch (\Throwable $e) {
            throw new Error($e->getMessage());
        }
    }

    public static function subscription(string $field, array $args, mixed $ctx): mixed
    {
        // Satu-tembak (desktop memakai HttpLink; error di-swallow seperti perilaku Rust).
        return match ($field) {
            'bannersStream' => BannerService::list($args['isActive'] ?? null, null),
            default         => throw new Error("Unknown subscription: {$field}"),
        };
    }

    public static function subscribe(string $field, array $args, mixed $ctx): iterable
    {
        yield self::subscription($field, $args, $ctx);
    }

    public static function relation(string $handler, string $field, mixed $root, mixed $ctx): mixed
    {
        $row = is_array($root) ? $root : [];
        try {
            return match ($handler) {
                'procurementOfficer' => $row['officerId'] ?? null ? ProcurementService::officerDetail($row['officerId']) : null,
                'procurementClient'  => $row['clientId'] ?? null ? ProcurementService::clientDetail($row['clientId']) : null,
                'companyContact'     => self::contactField($row, $field),
                'officerContact'     => self::officerContactField($row, $field),
                'metaFileName'       => self::metaField($row, 'file_name'),
                'metaFileSize'       => self::metaField($row, 'file_size'),
                'metaMimeType'       => self::metaField($row, 'mime_type'),
                default              => null,
            };
        } catch (\Throwable) {
            return null;
        }
    }

    private static function contactField(array $row, string $field): mixed
    {
        $col = match ($field) {
            'email' => 'emailContactId',
            'phone' => 'phoneContactId',
            default => 'faxContactId',
        };
        $id = $row[$col] ?? null;

        return $id ? CompanyService::contact($id) : null;
    }

    private static function officerContactField(array $row, string $field): mixed
    {
        $col = $field === 'email' ? 'emailContactId' : 'phoneContactId';
        $id  = $row[$col] ?? ($row[strtolower($col)] ?? null);

        return $id ? ProcurementService::contact($id) : null;
    }

    private static function metaField(array $row, string $key): mixed
    {
        $meta = $row['meta'] ?? null;
        if (is_string($meta)) {
            $meta = json_decode($meta, true);
        }
        if (! is_array($meta)) {
            return null;
        }
        $v = $meta[$key] ?? null;

        return $key === 'file_size' && $v !== null ? (int) $v : $v;
    }

    private static function fp(mixed $ctx): string
    {
        $fp = $ctx['fingerprint'] ?? null;
        if ($fp === null || $fp === '') {
            throw new Error('PC fingerprint not provided');
        }

        return $fp;
    }
}
