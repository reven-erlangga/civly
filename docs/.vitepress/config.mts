import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

// https://vitepress.dev/reference/site-config
export default withMermaid(
  defineConfig({
    title: "Civly",
    description: "Management asset",
    
    themeConfig: {
      search: {
        provider: 'local'
      },
      socialLinks: [
        { icon: 'github', link: 'https://github.com/DietrichGebert/ponytail' }
      ],
      editLink: {
        pattern: 'https://github.com/DietrichGebert/ponytail/edit/master/:path',
        text: 'Edit this page on GitHub'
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
              {
                text: 'Features (User Flow)',
                items: [
                  { text: 'Todo', link: '/guide/features/todo' },
                  { text: 'Company', link: '/guide/features/company' },
                  { text: 'Procurement', link: '/guide/features/procurement' },
                  { text: 'Event', link: '/guide/features/event' },
                  {
                    text: 'Ticket Management',
                    collapsed: false,
                    items: [
                      { text: 'Overview', link: '/guide/features/ticket/overview' },
                      { text: 'Assigning Ticket', link: '/guide/features/ticket/assigning' },
                      { text: 'List Ticket & Filter', link: '/guide/features/ticket/list' },
                      { text: 'Notification', link: '/guide/features/ticket/notification' },
                      { text: 'FAQ', link: '/guide/features/ticket/faq' }
                    ]
                  },
                  { text: 'Chatbot', link: '/guide/features/chatbot' },
                  { text: 'Upload & Compression', link: '/guide/features/upload' },
                  { text: 'Logs & Metrics', link: '/guide/features/logs_metrics' },
                  { text: 'Backup & Restore', link: '/guide/features/backup' },
                  { text: 'Activation & Licensing', link: '/guide/features/activation' },
                  { text: 'Sticky Notes', link: '/guide/features/sticky_note' },
                  { text: 'Banner', link: '/guide/features/banner' },
                  { text: 'Auto-Updater', link: '/guide/features/auto_updater' },
                  { text: 'File Lock & Encryption', link: '/guide/features/file_lock' },
                  { text: 'Trash (Recycle Bin)', link: '/guide/features/trash' }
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
                  { text: 'Chatbot NLP Engine', link: '/developer/features/chatbot' },
                  {
                    text: 'Ticket Technical Internals',
                    collapsed: false,
                    items: [
                      { text: 'Overview', link: '/developer/features/ticket/overview' },
                      { text: 'System Flow', link: '/developer/features/ticket/flow' },
                      { text: 'Database Schema', link: '/developer/features/ticket/database' },
                      { text: 'Folder Structure', link: '/developer/features/ticket/structure' }
                    ]
                  },
                  { text: 'Upload & Compression Engine', link: '/developer/features/upload' },
                  { text: 'Activation Rules & Validation', link: '/developer/features/activation' }
                ]
              }
            ],
            '/reference/': [
              { text: 'Reference Overview', link: '/reference/' },
              {
                text: 'GraphQL References',
                items: [
                  { text: 'Todo API', link: '/reference/features/todo' },
                  { text: 'Company API', link: '/reference/features/company' },
                  { text: 'Procurement API', link: '/reference/features/procurement' },
                  { text: 'Event API', link: '/reference/features/event' },
                  { text: 'Ticket API', link: '/reference/features/ticket' },
                  { text: 'Chatbot API', link: '/reference/features/chatbot' },
                  { text: 'Upload API', link: '/reference/features/upload' },
                  { text: 'Logs & Metrics API', link: '/reference/features/logs_metrics' },
                  { text: 'Backup API', link: '/reference/features/backup' },
                  { text: 'Activation API', link: '/reference/features/activation' },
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
              {
                text: 'Fitur',
                items: [
                  { text: 'Todo', link: '/id/guide/features/todo' },
                  { text: 'Company', link: '/id/guide/features/company' },
                  { text: 'Procurement', link: '/id/guide/features/procurement' },
                  { text: 'Event', link: '/id/guide/features/event' },
                  {
                    text: 'Manajemen Tiket',
                    collapsed: false,
                    items: [
                      { text: 'Overview', link: '/id/guide/features/ticket/overview' },
                      { text: 'Assigning Ticket', link: '/id/guide/features/ticket/assigning' },
                      { text: 'List Ticket & Filter', link: '/id/guide/features/ticket/list' },
                      { text: 'Notifikasi', link: '/id/guide/features/ticket/notification' },
                      { text: 'FAQ', link: '/id/guide/features/ticket/faq' }
                    ]
                  },
                  { text: 'Chatbot', link: '/id/guide/features/chatbot' },
                  { text: 'Upload & Kompresi', link: '/id/guide/features/upload' },
                  { text: 'Logs & Metrics', link: '/id/guide/features/logs_metrics' },
                  { text: 'Backup & Restore', link: '/id/guide/features/backup' },
                  { text: 'Aktivasi & Lisensi', link: '/id/guide/features/activation' },
                  { text: 'Sticky Notes', link: '/id/guide/features/sticky_note' },
                  { text: 'Banner', link: '/id/guide/features/banner' },
                  { text: 'Auto-Updater', link: '/id/guide/features/auto_updater' },
                  { text: 'Kunci Berkas & Enkripsi', link: '/id/guide/features/file_lock' },
                  { text: 'Trash (Keranjang Sampah)', link: '/id/guide/features/trash' }
                ]
              }
            ],
            '/id/developer/': [
              { text: 'Arsitektur', link: '/id/developer/' },
              { text: 'Persiapan Dev', link: '/id/developer/setup' },
              { text: 'Panduan Testing', link: '/developer/testing' },
              {
                text: 'Internal Teknis',
                items: [
                  { text: 'Arsitektur Keamanan', link: '/developer/features/security' },
                  { text: 'Chatbot NLP Engine', link: '/id/developer/features/chatbot' },
                  {
                    text: 'Internal Teknis Tiket',
                    collapsed: false,
                    items: [
                      { text: 'Overview', link: '/id/developer/features/ticket/overview' },
                      { text: 'Aliran Sistem', link: '/id/developer/features/ticket/flow' },
                      { text: 'Skema Database', link: '/id/developer/features/ticket/database' },
                      { text: 'Struktur Folder', link: '/id/developer/features/ticket/structure' }
                    ]
                  },
                  { text: 'Upload & Compression Engine', link: '/id/developer/features/upload' },
                  { text: 'Aturan Aktivasi & Validasi', link: '/id/developer/features/activation' }
                ]
              }
            ],
            '/id/reference/': [
              { text: 'Referensi Overview', link: '/id/reference/' },
              {
                text: 'Referensi GraphQL',
                items: [
                  { text: 'Todo API', link: '/id/reference/features/todo' },
                  { text: 'Company API', link: '/id/reference/features/company' },
                  { text: 'Procurement API', link: '/id/reference/features/procurement' },
                  { text: 'Event API', link: '/id/reference/features/event' },
                  { text: 'Ticket API', link: '/id/reference/features/ticket' },
                  { text: 'Chatbot API', link: '/id/reference/features/chatbot' },
                  { text: 'Upload API', link: '/id/reference/features/upload' },
                  { text: 'Logs & Metrics API', link: '/id/reference/features/logs_metrics' },
                  { text: 'Backup API', link: '/id/reference/features/backup' },
                  { text: 'Activation API', link: '/id/reference/features/activation' },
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
