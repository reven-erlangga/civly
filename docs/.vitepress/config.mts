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
    
    locales: {
      root: {
        label: 'English',
        lang: 'en',
        themeConfig: {
          nav: [
            { text: 'Guide', link: '/guide/' },
            { text: 'Developer', link: '/developer/' },
            { text: 'Reference', link: '/reference/' }
          ],
          sidebar: {
            '/guide/': [
              { text: 'Overview', link: '/guide/' },
              { text: 'Getting Started', link: '/guide/getting-started' },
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
                  { text: 'Server Config', link: '/guide/features/server_config' },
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
                  { text: 'Upload & Compression Engine', link: '/developer/features/upload' }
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
          nav: [
            { text: 'Panduan', link: '/id/guide/' },
            { text: 'Developer', link: '/id/developer/' },
            { text: 'Referensi', link: '/id/reference/' }
          ],
          sidebar: {
            '/id/guide/': [
              { text: 'Pendahuluan', link: '/id/guide/' },
              { text: 'Memulai', link: '/id/guide/getting-started' },
              {
                text: 'Fitur',
                items: [
                  { text: 'Dashboard', link: '/id/guide/features/dashboard' },
                  { text: 'Perusahaan', link: '/id/guide/features/company' },
                  { text: 'Dokumen & Penampil Berkas', link: '/id/guide/features/documents' },
                  { text: 'Pengadaan', link: '/id/guide/features/procurement' },
                  { text: 'Acara & Kalender', link: '/id/guide/features/event' },
                  { text: 'Catatan Tempel', link: '/id/guide/features/sticky_note' },
                  { text: 'Notifikasi', link: '/id/guide/features/notifications' },
                  { text: 'Pencarian', link: '/id/guide/features/search' },
                  { text: 'Quick Create & Menu Konteks', link: '/id/guide/features/quick_create' },
                  { text: 'Upload & Kompresi', link: '/id/guide/features/upload' },
                  { text: 'Kunci Berkas & Enkripsi', link: '/id/guide/features/file_lock' },
                  { text: 'Banner', link: '/id/guide/features/banner' },
                  { text: 'Trash (Keranjang Sampah)', link: '/id/guide/features/trash' },
                  { text: 'Log Aktivitas & Statistik Sistem', link: '/id/guide/features/logs_metrics' },
                  { text: 'Backup & Restore', link: '/id/guide/features/backup' }
                ]
              },
              {
                text: 'Aplikasi',
                items: [
                  { text: 'Preferensi', link: '/id/guide/features/preferences' },
                  { text: 'Konfigurasi Server', link: '/id/guide/features/server_config' },
                  { text: 'Izin & Onboarding', link: '/id/guide/features/permissions' },
                  { text: 'Setup Wizard (Pertama Kali)', link: '/id/guide/features/setup_wizard' },
                  { text: 'Indikator Aktivitas & Sinkron', link: '/id/guide/features/activity_indicator' },
                  { text: 'Auto-Updater', link: '/id/guide/features/auto_updater' },
                  { text: 'Updater Desktop (Klien)', link: '/id/guide/features/desktop_updater' }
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
                  { text: 'Upload & Compression Engine', link: '/id/developer/features/upload' }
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
