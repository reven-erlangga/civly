<script lang="ts">
    import {
        LayoutGrid, Calendar, FileEdit, Archive, Trash2, Building,
        FileText, Folder as FolderIcon, Briefcase, Ticket, Activity, ListChecks, Settings,
        Diamond, ZoomIn, ZoomOut, Minus, Plus, ArrowLeft, ArrowRight,
        FileSpreadsheet, Image as ImageIcon, FileCode, Download, Printer,
        Share2, CheckCircle2, RefreshCw, KeyRound, Shield, Pencil,
        Monitor, HardDrive, Cpu, MemoryStick, Waypoints, Fingerprint,
        X, Search, ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
        Check, Upload, Pin, Info, AlertTriangle, AlertCircle, Bell,
        Mail, Phone, Copy, Eye, Clock, User, Send, Database, Server,
        Home, MoreHorizontal, Filter, Star, Link, ExternalLink, Lock,
        Unlock, Menu, HelpCircle, Tag, Sun, Moon, Pause, Play,
        Maximize2, Minimize2, Bookmark, MessageCircle, MessageSquare,
        Sparkles, Cloud, Globe, Palette,
    } from "@lucide/svelte";

    let { name, size = 18 }: { name: string; size?: number } = $props();

    const iconName = $derived(name.startsWith("m-") ? name.slice(2) : name);

    const iconMap: Record<string, any> = {
        "grid": LayoutGrid, "calendar": Calendar, "edit": FileEdit,
        "pencil": Pencil,        "cloud": Cloud, "trash": Trash2, "box": Building,
        "folder": FolderIcon, "file": FileText, "file-pdf": FileText, "file-txt": FileText, "file-text": FileText,
        "archive": Archive,
        "briefcase": Briefcase, "printer": Printer, "globe": Globe,
        "alert-circle": AlertCircle, "palette": Palette, "loading": RefreshCw,
        "file-excel": FileSpreadsheet, "excel": FileSpreadsheet,
        "file-image": ImageIcon, "image": ImageIcon, "project": Briefcase,
        "ticket": Ticket, "chart": Activity, "list": ListChecks,
        "gear": Settings, "arrow-left": ArrowLeft, "back": ArrowLeft,
        "check-circle": CheckCircle2, "check": CheckCircle2,
        "refresh": RefreshCw, "spin": RefreshCw, "key": KeyRound,
        "shield": Shield, "zoom-in": ZoomIn, "plus": Plus,
        "zoom-out": ZoomOut, "minus": ZoomOut, "download": Download,
        "print": Printer, "share": Share2, "monitor": Monitor,
        "display": Monitor, "cpu": Cpu, "memory": MemoryStick,
        "arch": Waypoints, "serial": Fingerprint, "fingerprint": Fingerprint,
        "storage": HardDrive, "hdd": HardDrive, "close": X, "x": X,
        "search": Search, "chevron-left": ChevronLeft,
        "chevron-right": ChevronRight, "chevron-down": ChevronDown,
        "chevron-up": ChevronUp, "checkmark": Check, "upload": Upload,
        "pin": Pin, "info": Info, "warning": AlertTriangle,
        "alert": AlertCircle, "bell": Bell, "notification": Bell,
        "mail": Mail, "email": Mail, "phone": Phone, "copy": Copy,
        "eye": Eye, "clock": Clock, "user": User, "send": Send,
        "database": Database, "server": Server, "home": Home,
        "more": MoreHorizontal, "filter": Filter, "star": Star,
        "link": Link, "external-link": ExternalLink, "lock": Lock,
        "unlock": Unlock, "menu": Menu, "help-circle": HelpCircle,
        "tag": Tag, "sun": Sun, "moon": Moon, "pause": Pause,
        "play": Play, "maximize": Maximize2, "minimize": Minimize2,
        "bookmark": Bookmark, "message-circle": MessageCircle,
        "message-square": MessageSquare, "arrow-right": ArrowRight,
        "activity": Activity, "sparkles": Sparkles,
        "sticky-note": FileText, "building": Building,
    };

    const IconComponent = $derived(iconMap[iconName] || Diamond);
</script>

{#if IconComponent}<IconComponent {size} />{/if}
