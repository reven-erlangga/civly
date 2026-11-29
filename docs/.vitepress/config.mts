import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-mermaid'

// https://vitepress.dev/reference/site-config
export default withMermaid(
  defineConfig({
    title: "Civly",
    description: "Management asset",

    // Feature pages for removed/never-shipped features stay in the repo for
    // history but must not be built or shown (sidebar/search/links).
    srcExclude: [
      'guide/features/todo.md',
      'guide/features/project.md',
      'guide/features/activation.md',
      'guide/features/ticket/**',
      'id/guide/features/todo.md',
      'id/guide/features/project.md',
      'id/guide/features/activation.md',
      'id/guide/features/ticket/**',
      'developer/features/activation.md',
      'developer/features/ticket.md',
      'developer/features/ticket/**',
      'id/developer/features/activation.md',
      'id/developer/features/ticket.md',
      'id/developer/features/ticket/**',
      'reference/features/todo.md',
      'reference/features/ticket.md',
      'reference/features/activation.md',
      'id/reference/features/todo.md',
      'id/reference/features/ticket.md',
      'id/reference/features/activation.md'
    ],

    themeConfig: {
      search: {
        provider: 'local'
      }
    },

    // Mermaid (v11) ships dayjs as a CJS bundle; Vite pre-bundles it as ESM and
    // the docs page fails with "does not provide an export named 'default'".
    // Interop for these CJS deps keeps the diagrams rendering.
    vite: {
      optimizeDeps: {
        needsInterop: ['dayjs', 'debug'],
      },
    },

    locales: {
      root: {
        label: 'English',
        lang: 'en',
        themeConfig: {
          outline: { label: 'On this page' },
          langMenuLabel: 'Change language',
          sidebarMenuLabel: 'Menu',
          returnToTopLabel: 'Return to top',
          darkModeSwitchLabel: 'Appearance',
          docFooter: { prev: 'Previous page', next: 'Next page' },
          search: {
            provider: 'local',
            options: {
              translations: {
                button: { buttonText: 'Search', buttonAriaLabel: 'Search' },
                modal: {
                  noResultsText: 'No results for',
                  resetButtonTitle: 'Reset search',
                  footer: {
                    selectText: 'to select',
                    navigateText: 'to navigate',
                    closeText: 'to close',
                  },
                },
              },
            },
          },
          nav: [
            { text: 'Guide', link: '/guide/' },
            { text: 'Developer', link: '/developer/' },
            { text: 'Reference', link: '/reference/' }
          ],
          sidebar: {
            '/guide/': [
              { text: 'Overview', link: '/guide/' },
              { text: 'Core Concepts', link: '/guide/concepts' },
              { text: 'Getting Started', link: '/guide/getting-started' },
              { text: 'FAQ', link: '/guide/faq' },
              {
                text: 'Features',
                items: [
                  { text: 'Dashboard', link: '/guide/features/dashboard' },
                  { text: 'Company', link: '/guide/features/company' },
                  { text: 'Documents & File Viewer', link: '/guide/features/documents' },
                  { text: 'Procurement', link: '/guide/features/procurement' },
                  { text: 'Events & Calendar', link: '/guide/features/event' },
                  { text: 'Sticky Notes', link: '/guide/features/sticky_note' },
                  { text: 'Notifications', link: '/guide/features/notifications' },
                  { text: 'Search', link: '/guide/features/search' },
                  { text: 'Quick Create & Context Menu', link: '/guide/features/quick_create' },
                  { text: 'Upload & Compression', link: '/guide/features/upload' },
                  { text: 'File Lock & Encryption', link: '/guide/features/file_lock' },
                  { text: 'Banner', link: '/guide/features/banner' },
                  { text: 'Trash (Recycle Bin)', link: '/guide/features/trash' },
                  { text: 'Activity Logs & System Stats', link: '/guide/features/logs_metrics' },
                  { text: 'Backup & Restore', link: '/guide/features/backup' }
                ]
              },
              {
                text: 'Application',
                items: [
                  { text: 'Preferences', link: '/guide/features/preferences' },
                  { text: 'Server Configuration', link: '/guide/features/server_config' },
                  { text: 'Permissions & Onboarding', link: '/guide/features/permissions' },
                  { text: 'Setup Wizard (First Run)', link: '/guide/features/setup_wizard' },
                  { text: 'Activity Indicator & Sync', link: '/guide/features/activity_indicator' },
                  { text: 'Auto-Updater', link: '/guide/features/auto_updater' },
                  { text: 'Desktop Updater (Client)', link: '/guide/features/desktop_updater' }
                ]
              }
            ],
            '/developer/': [
              { text: 'Architecture Overview', link: '/developer/architecture' },
              { text: 'Developer Setup', link: '/developer/setup' },
              { text: 'Testing Guide', link: '/developer/testing' },
              {
                text: 'Technical Internals',
                items: [
                  { text: 'Security Architecture', link: '/developer/features/security' },
                  { text: 'Upload & Compression Engine', link: '/developer/features/upload' },
                  { text: 'Offline-First Sync', link: '/developer/features/sync' },
                  { text: 'Backup & Restore', link: '/developer/features/backup' },
                  { text: 'Trash (Soft Delete)', link: '/developer/features/trash' },
                  { text: 'Auto-Updater', link: '/developer/features/updater' }
                ]
              }
            ],
            '/reference/': [
              { text: 'Reference Overview', link: '/reference/' },
              {
                text: 'GraphQL References',
                items: [
                  { text: 'Company API', link: '/reference/features/company' },
                  { text: 'Procurement API', link: '/reference/features/procurement' },
                  { text: 'Event API', link: '/reference/features/event' },
                  { text: 'Upload API', link: '/reference/features/upload' },
                  { text: 'Logs & Metrics API', link: '/reference/features/logs_metrics' },
                  { text: 'Backup API', link: '/reference/features/backup' },
                  { text: 'Sticky Notes API', link: '/reference/features/sticky_note' },
                  { text: 'Banner API', link: '/reference/features/banner' },
                  { text: 'Auto-Updater API', link: '/reference/features/auto_updater' },
                  { text: 'Trash API', link: '/reference/features/trash' }
                ]
              }
            ]
          }
        }
      },
      id: {
        label: 'Bahasa Indonesia',
        lang: 'id',
        link: '/id/',
        themeConfig: {
          outline: { label: 'Di halaman ini' },
          langMenuLabel: 'Ubah bahasa',
          sidebarMenuLabel: 'Menu',
          returnToTopLabel: 'Kembali ke atas',
          darkModeSwitchLabel: 'Tampilan',
          docFooter: { prev: 'Sebelumnya', next: 'Berikutnya' },
          search: {
            provider: 'local',
            options: {
              translations: {
                button: { buttonText: 'Cari', buttonAriaLabel: 'Cari di dokumentasi' },
                modal: {
                  noResultsText: 'Tidak ada hasil untuk',
                  resetButtonTitle: 'Reset pencarian',
                  footer: {
                    selectText: 'untuk memilih',
                    navigateText: 'untuk berpindah',
                    closeText: 'untuk menutup',
                  },
                },
              },
            },
          },
          nav: [
            { text: 'Panduan', link: '/id/guide/' },
            { text: 'Pengembang', link: '/id/developer/' },
            { text: 'Referensi', link: '/id/reference/' }
          ],
          sidebar: {
            '/id/guide/': [
              { text: 'Pendahuluan', link: '/id/guide/' },
              { text: 'Konsep Dasar', link: '/id/guide/konsep-dasar' },
              { text: 'Memulai', link: '/id/guide/getting-started' },
              { text: 'FAQ', link: '/id/guide/faq' },
              {
                text: 'Fitur',
                items: [
                  { text: 'Dasbor', link: '/id/guide/features/dashboard' },
                  { text: 'Perusahaan', link: '/id/guide/features/company' },
                  { text: 'Dokumen & Penampil Berkas', link: '/id/guide/features/documents' },
                  { text: 'Pengadaan', link: '/id/guide/features/procurement' },
                  { text: 'Acara & Kalender', link: '/id/guide/features/event' },
                  { text: 'Catatan Tempel', link: '/id/guide/features/sticky_note' },
                  { text: 'Notifikasi', link: '/id/guide/features/notifications' },
                  { text: 'Pencarian', link: '/id/guide/features/search' },
                  { text: 'Aksi Cepat & Menu Konteks', link: '/id/guide/features/quick_create' },
                  { text: 'Unggah & Kompresi', link: '/id/guide/features/upload' },
                  { text: 'Kunci Berkas & Enkripsi', link: '/id/guide/features/file_lock' },
                  { text: 'Spanduk', link: '/id/guide/features/banner' },
                  { text: 'Tempat Sampah', link: '/id/guide/features/trash' },
                  { text: 'Log Aktivitas & Statistik Sistem', link: '/id/guide/features/logs_metrics' },
                  { text: 'Cadangan & Pulihkan', link: '/id/guide/features/backup' }
                ]
              },
              {
                text: 'Aplikasi',
                items: [
                  { text: 'Preferensi', link: '/id/guide/features/preferences' },
                  { text: 'Konfigurasi Server', link: '/id/guide/features/server_config' },
                  { text: 'Izin & Onboarding', link: '/id/guide/features/permissions' },
                  { text: 'Pengaturan Awal', link: '/id/guide/features/setup_wizard' },
                  { text: 'Indikator Aktivitas & Sinkron', link: '/id/guide/features/activity_indicator' },
                  { text: 'Pembaruan Otomatis', link: '/id/guide/features/auto_updater' },
                  { text: 'Cek Pembaruan (Klien)', link: '/id/guide/features/desktop_updater' }
                ]
              }
            ],
            '/id/developer/': [
              { text: 'Arsitektur', link: '/id/developer/' },
              { text: 'Persiapan Dev', link: '/id/developer/setup' },
              { text: 'Panduan Testing', link: '/id/developer/testing' },
              {
                text: 'Internal Teknis',
                items: [
                  { text: 'Arsitektur Keamanan', link: '/id/developer/features/security' },
                  { text: 'Upload & Compression Engine', link: '/id/developer/features/upload' },
                  { text: 'Sinkronisasi Offline-First', link: '/id/developer/features/sync' },
                  { text: 'Backup & Restore', link: '/id/developer/features/backup' },
                  { text: 'Trash (Soft Delete)', link: '/id/developer/features/trash' },
                  { text: 'Auto-Updater', link: '/id/developer/features/updater' }
                ]
              }
            ],
            '/id/reference/': [
              { text: 'Referensi Overview', link: '/id/reference/' },
              {
                text: 'Referensi GraphQL',
                items: [
                  { text: 'Company API', link: '/id/reference/features/company' },
                  { text: 'Procurement API', link: '/id/reference/features/procurement' },
                  { text: 'Event API', link: '/id/reference/features/event' },
                  { text: 'Upload API', link: '/id/reference/features/upload' },
                  { text: 'Logs & Metrics API', link: '/id/reference/features/logs_metrics' },
                  { text: 'Backup API', link: '/id/reference/features/backup' },
                  { text: 'Sticky Notes API', link: '/id/reference/features/sticky_note' },
                  { text: 'Banner API', link: '/id/reference/features/banner' },
                  { text: 'Auto-Updater API', link: '/id/reference/features/auto_updater' },
                  { text: 'Trash API', link: '/id/reference/features/trash' }
                ]
              }
            ]
          }
        }
      }
    }
  })
)
