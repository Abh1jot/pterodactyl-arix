import React from 'react';

interface LogoProps {
    className?: string;
}

export const VanillaLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Minecraft Grass Block 3D isometric representation */}
        <path d="M32 10L52 21.5L32 33L12 21.5L32 10Z" fill="#5D9938"/>
        <path d="M32 10L42 15.75L22 27.25L12 21.5L32 10Z" fill="#6FA642"/>
        <path d="M12 21.5L32 33V54L12 42.5V21.5Z" fill="#755236"/>
        <path d="M32 33L52 21.5V42.5L32 54V33Z" fill="#573D26"/>
        {/* Grass dripping on sides */}
        <path d="M12 21.5L32 33V39L27 36L25 40L19 36.5L16 41L12 37.5V21.5Z" fill="#4D7F28"/>
        <path d="M32 33L52 21.5V37.5L48 41L45 36.5L39 40L37 36L32 39V33Z" fill="#3F6B1E"/>
    </svg>
);

export const PaperLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Rainbow multi-colored outer circle */}
        <circle cx="32" cy="32" r="21" stroke="url(#paper_rainbow)" strokeWidth="3.5" strokeDasharray="6 2"/>
        {/* Paper origami plane */}
        <path d="M22 38L44 19L33 45L29 36L22 38Z" fill="#FFFFFF"/>
        <path d="M29 36L44 19L33 45L29 36Z" fill="#E2E8F0"/>
        <path d="M29 36L33 45V39L29 36Z" fill="#CBD5E1"/>
        <defs>
            <linearGradient id="paper_rainbow" x1="11" y1="11" x2="53" y2="53" gradientUnits="userSpaceOnUse">
                <stop stopColor="#EF4444"/>
                <stop offset="0.25" stopColor="#F59E0B"/>
                <stop offset="0.5" stopColor="#10B981"/>
                <stop offset="0.75" stopColor="#3B82F6"/>
                <stop offset="1" stopColor="#8B5CF6"/>
            </linearGradient>
        </defs>
    </svg>
);

export const PufferfishLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Pufferfish body */}
        <circle cx="32" cy="32" r="18" fill="#F59E0B"/>
        <circle cx="32" cy="32" r="15" fill="#FBBF24"/>
        <path d="M17 32C17 39.5 23.5 46 32 46C40.5 46 47 39.5 47 32" fill="#FEF3C7"/>
        {/* Spikes */}
        <path d="M32 10L35 15H29L32 10ZM10 32L15 29V35L10 32ZM54 32L49 29V35L54 32ZM32 54L29 49H35L32 54ZM16 16L21 19L19 21L16 16ZM48 16L45 21L43 19L48 16ZM16 48L19 43L21 45L16 48ZM48 48L43 45L45 43L48 48Z" fill="#D97706"/>
        {/* Eyes & mouth */}
        <circle cx="26" cy="27" r="3.5" fill="#1E293B"/>
        <circle cx="27" cy="26" r="1.2" fill="#FFFFFF"/>
        <circle cx="38" cy="27" r="3.5" fill="#1E293B"/>
        <circle cx="39" cy="26" r="1.2" fill="#FFFFFF"/>
        <ellipse cx="32" cy="35" rx="3" ry="2" fill="#D97706"/>
    </svg>
);

export const SpigotLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Metal Spigot tap */}
        <path d="M14 26H22V36H14V26Z" fill="#64748B"/>
        <path d="M22 29H34V33H22V29Z" fill="#94A3B8"/>
        <path d="M34 26H44V36H34V26Z" fill="#64748B"/>
        <path d="M40 36V44H36V36H40Z" fill="#475569"/>
        {/* Tap Turn Handle */}
        <rect x="25" y="16" width="6" height="10" fill="#475569"/>
        <path d="M18 16H38V20H18V16Z" fill="#E2E8F0" rx="2"/>
        {/* Spigot text */}
        <text x="14" y="53" fill="#F59E0B" fontSize="10" fontWeight="900" fontFamily="sans-serif">Spigot</text>
    </svg>
);

export const FoliaLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Rainbow multi-threaded feather */}
        <path d="M48 14C48 14 38 20 30 30C22 40 20 48 20 48C20 48 28 46 36 38C44 30 48 14 48 14Z" fill="url(#folia_rainbow)"/>
        <path d="M48 14L18 50" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round"/>
        <defs>
            <linearGradient id="folia_rainbow" x1="18" y1="50" x2="48" y2="14" gradientUnits="userSpaceOnUse">
                <stop stopColor="#06B6D4"/>
                <stop offset="0.33" stopColor="#10B981"/>
                <stop offset="0.66" stopColor="#F59E0B"/>
                <stop offset="1" stopColor="#EC4899"/>
            </linearGradient>
        </defs>
    </svg>
);

export const PurpurLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Isometric glowing purple cube */}
        <path d="M32 12L52 23.5V46.5L32 58L12 46.5V23.5L32 12Z" stroke="#C084FC" strokeWidth="3" fill="#581C87" fillOpacity="0.4"/>
        <path d="M32 12V35M32 58V35M12 23.5L32 35L52 23.5" stroke="#E9D5FF" strokeWidth="2.5"/>
        <path d="M22 17.5L42 29M42 41L22 29.5M32 23.5L12 35M52 35L32 46.5" stroke="#A855F7" strokeWidth="1.5" strokeDasharray="3 3"/>
    </svg>
);

export const WaterfallLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Waterfall landscape */}
        <path d="M14 16H50V48H14V16Z" fill="#1E293B" rx="4"/>
        <path d="M14 16H26L24 48H14V16Z" fill="#047857"/>
        <path d="M38 16H50V48H40L38 16Z" fill="#047857"/>
        <path d="M25 16H39L38 48H26L25 16Z" fill="#0284C7"/>
        <path d="M28 20V46M32 16V48M35 22V44" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round"/>
        {/* Skull overlay */}
        <circle cx="46" cy="44" r="7" fill="#EF4444"/>
        <text x="42" y="47" fill="#FFFFFF" fontSize="9">💀</text>
    </svg>
);

export const VelocityLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Futuristic cyan velocity streak logo */}
        <path d="M14 26L34 20L48 24L52 32L48 40L34 44L14 38L22 32L14 26Z" fill="#06B6D4"/>
        <path d="M22 32L48 24L38 32L48 40L22 32Z" fill="#22D3EE"/>
        <path d="M30 32H44" stroke="#ECFEFF" strokeWidth="3" strokeLinecap="round"/>
    </svg>
);

export const FabricLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Fabric parchment scroll */}
        <path d="M20 18L44 42L38 48L14 24L20 18Z" fill="#E2E8F0"/>
        <path d="M18 16C22 12 26 16 26 16L48 38C48 38 52 42 48 46C44 50 40 46 40 46L18 24C18 24 14 20 18 16Z" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="2"/>
        <line x1="24" y1="20" x2="42" y2="38" stroke="#CBD5E1" strokeWidth="2" strokeDasharray="3 3"/>
        {/* Blue string tie */}
        <path d="M30 26L36 32" stroke="#3B82F6" strokeWidth="4" strokeLinecap="round"/>
    </svg>
);

export const BungeeCordLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* BungeeCord rope and board */}
        <path d="M12 24C12 24 20 28 32 28C44 28 52 24 52 24" stroke="#F59E0B" strokeWidth="3"/>
        <path d="M14 28H50V40H14V28Z" fill="#78350F" rx="3" stroke="#B45309" strokeWidth="2"/>
        <text x="16" y="37" fill="#FEF3C7" fontSize="8" fontWeight="800" fontFamily="sans-serif">BungeeCord</text>
    </svg>
);

export const QuiltLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Quilt colorful patchwork */}
        <rect x="16" y="16" width="16" height="16" fill="#A855F7" rx="2"/>
        <rect x="32" y="16" width="16" height="16" fill="#EC4899" rx="2"/>
        <rect x="16" y="32" width="16" height="16" fill="#06B6D4" rx="2"/>
        <rect x="32" y="32" width="16" height="16" fill="#8B5CF6" rx="2"/>
        <circle cx="24" cy="24" r="2" fill="#FFFFFF"/>
        <circle cx="40" cy="40" r="2" fill="#FFFFFF"/>
        <text x="44" y="24" fill="#F59E0B" fontSize="12">⚠️</text>
    </svg>
);

export const ForgeLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Forge Anvil */}
        <path d="M14 20H50V26C44 26 40 28 38 34H26C24 28 20 26 14 26V20Z" fill="#94A3B8"/>
        <path d="M24 34H40V40H24V34Z" fill="#64748B"/>
        <path d="M18 40H46V46H18V40Z" fill="#475569" rx="2"/>
        <text x="17" y="55" fill="#F97316" fontSize="9" fontWeight="900" fontFamily="sans-serif">FORGE</text>
    </svg>
);

export const NeoForgeLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* NeoForge Fox Mascot */}
        <path d="M16 18L26 34H18L16 18Z" fill="#EA580C"/>
        <path d="M48 18L38 34H46L48 18Z" fill="#EA580C"/>
        <path d="M22 28H42L48 42L32 52L16 42L22 28Z" fill="#F97316"/>
        <path d="M26 40L32 52L38 40H26Z" fill="#FFFFFF"/>
        <circle cx="27" cy="36" r="2.5" fill="#1E293B"/>
        <circle cx="37" cy="36" r="2.5" fill="#1E293B"/>
        <polygon points="30,44 34,44 32,47" fill="#1E293B"/>
    </svg>
);

export const MohistLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Mohist Dual-color split gear */}
        <circle cx="32" cy="32" r="18" stroke="#0284C7" strokeWidth="4" strokeDasharray="6 3"/>
        <path d="M32 14C41.94 14 50 22.06 50 32C50 41.94 41.94 50 32 50V14Z" fill="#EC4899" fillOpacity="0.8"/>
        <path d="M32 14C22.06 14 14 22.06 14 32C14 41.94 22.06 50 32 50V14Z" fill="#0284C7" fillOpacity="0.8"/>
        <circle cx="32" cy="32" r="8" fill="#1E293B"/>
    </svg>
);

export const ArclightLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Crescent Moon & Rainbow Arch */}
        <path d="M36 16C26 16 18 24 18 34C18 44 26 52 36 52C28 48 24 42 24 34C24 26 28 20 36 16Z" fill="#FBBF24"/>
        <path d="M26 40C32 30 42 30 48 40" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round"/>
        <text x="32" y="36" fill="#F8FAFC" fontSize="10" fontWeight="900">ARC</text>
    </svg>
);

export const SpongeLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Sponge Yellow Block with pores */}
        <rect x="16" y="16" width="32" height="32" rx="6" fill="#FACC15"/>
        <circle cx="24" cy="24" r="3" fill="#CA8A04"/>
        <circle cx="38" cy="22" r="2" fill="#CA8A04"/>
        <circle cx="34" cy="32" r="3.5" fill="#CA8A04"/>
        <circle cx="22" cy="38" r="2" fill="#CA8A04"/>
        <circle cx="40" cy="40" r="2.5" fill="#CA8A04"/>
    </svg>
);

export const LeavesLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Leaves Green Circle with Neon Leaf */}
        <circle cx="32" cy="32" r="18" stroke="#10B981" strokeWidth="2.5"/>
        <path d="M24 40C24 40 26 26 40 24C40 24 38 38 24 40Z" fill="#10B981" fillOpacity="0.2" stroke="#34D399" strokeWidth="2"/>
        <line x1="24" y1="40" x2="36" y2="28" stroke="#6EE7B7" strokeWidth="1.5"/>
    </svg>
);

export const CanvasLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Canvas cosmic ocean swirl */}
        <circle cx="32" cy="32" r="18" fill="#1E1B4B"/>
        <path d="M32 14C41.94 14 50 22.06 50 32C44 28 38 34 32 30C26 26 24 38 18 36C15.5 35 14 33.5 14 32C14 22.06 22.06 14 32 14Z" fill="#38BDF8"/>
        <circle cx="38" cy="22" r="3" fill="#EC4899"/>
        <circle cx="26" cy="42" r="4" fill="#8B5CF6"/>
    </svg>
);

export const BedrockLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* Minecraft Bedrock texture block */}
        <rect x="14" y="14" width="36" height="36" rx="4" fill="#334155"/>
        <path d="M14 14H24V24H14V14ZM30 18H40V28H30V18ZM20 28H30V38H20V28ZM36 34H46V44H36V34ZM16 38H24V46H16V38ZM28 40H36V48H28V40Z" fill="#0F172A"/>
        <path d="M24 14H30V20H24V14ZM40 24H48V32H40V24ZM14 32H20V38H14V32ZM32 28H38V34H32V28ZM22 44H28V50H22V44Z" fill="#64748B"/>
    </svg>
);

export const PocketMineLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* PocketMine-MP blue gem / pickaxe */}
        <path d="M32 14L48 24V40L32 50L16 40V24L32 14Z" fill="#0284C7" stroke="#38BDF8" strokeWidth="2"/>
        <path d="M32 14V32M32 50V32M16 24L32 32L48 24" stroke="#E0F2FE" strokeWidth="2"/>
        <circle cx="32" cy="32" r="4" fill="#FFFFFF"/>
    </svg>
);

export const GeyserLogo: React.FC<LogoProps> = ({ className = 'w-12 h-12' }) => (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="64" height="64" rx="14" fill="#2E3440" fillOpacity="0.3"/>
        {/* GeyserMC erupting water geyser */}
        <path d="M32 12C32 12 24 24 24 34C24 40 27 46 32 46C37 46 40 40 40 34C40 24 32 12 32 12Z" fill="#38BDF8"/>
        <path d="M32 20C32 20 28 28 28 34C28 38 29.5 42 32 42C34.5 42 36 38 36 34C36 28 32 20 32 20Z" fill="#E0F2FE"/>
        <circle cx="22" cy="28" r="2.5" fill="#38BDF8"/>
        <circle cx="42" cy="24" r="2" fill="#38BDF8"/>
        <path d="M16 50H48" stroke="#64748B" strokeWidth="3" strokeLinecap="round"/>
    </svg>
);
