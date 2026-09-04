import React, { useState, useEffect } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import Spinner from '@/components/elements/Spinner';
import useFlash from '@/plugins/useFlash';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import { 
    LuPackage, LuSearch, LuDownload, LuTrash2, LuCheck, LuExternalLink, 
    LuLayers, LuSparkles, LuGlobe, LuPlus, LuRotateCcw, LuCpu
} from 'react-icons/lu';
import { FaNodeJs, FaPython } from 'react-icons/fa';

interface InstalledPackage {
    name: string;
    version: string;
    isDev?: boolean;
}

interface SearchResult {
    name: string;
    version: string;
    description: string;
    publisher?: string;
    homepage?: string;
    isInstalled?: boolean;
}

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [activeTab, setActiveTab] = useState<'node' | 'python'>('node');
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // Node state
    const [packageJson, setPackageJson] = useState<any>(null);
    const [nodePackages, setNodePackages] = useState<InstalledPackage[]>([]);

    // Python state
    const [requirementsTxt, setRequirementsTxt] = useState<string>('');
    const [pythonPackages, setPythonPackages] = useState<InstalledPackage[]>([]);

    // Search state
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
    const [searching, setSearching] = useState(false);

    const loadInstalledPackages = async () => {
        setLoading(true);
        clearFlashes('packages');

        // Check package.json
        try {
            const pkgRaw = await getFileContents(uuid, 'package.json');
            const parsed = JSON.parse(pkgRaw);
            setPackageJson(parsed);

            const deps: InstalledPackage[] = [];
            if (parsed.dependencies) {
                Object.entries(parsed.dependencies).forEach(([name, ver]) => {
                    deps.push({ name, version: String(ver) });
                });
            }
            if (parsed.devDependencies) {
                Object.entries(parsed.devDependencies).forEach(([name, ver]) => {
                    deps.push({ name, version: String(ver), isDev: true });
                });
            }
            setNodePackages(deps);
            setActiveTab('node');
        } catch {
            setPackageJson(null);
            setNodePackages([]);
        }

        // Check requirements.txt
        try {
            const reqRaw = await getFileContents(uuid, 'requirements.txt');
            setRequirementsTxt(reqRaw);

            const pyDeps: InstalledPackage[] = [];
            reqRaw.split('\n').forEach((line) => {
                const trimmed = line.trim();
                if (!trimmed || trimmed.startsWith('#')) return;

                const match = trimmed.match(/^([a-zA-Z0-9_\-.]+)([=><~^!]+.*)?$/);
                if (match) {
                    pyDeps.push({
                        name: match[1],
                        version: match[2] ? match[2].replace(/^[=><~^!]+/, '') : 'latest',
                    });
                }
            });
            setPythonPackages(pyDeps);
            if (!packageJson) {
                setActiveTab('python');
            }
        } catch {
            setRequirementsTxt('');
            setPythonPackages([]);
        }

        setLoading(false);
    };

    useEffect(() => {
        loadInstalledPackages();
    }, [uuid]);

    // Live search NPM / PyPI
    useEffect(() => {
        if (!searchQuery.trim() || searchQuery.length < 2) {
            setSearchResults([]);
            return;
        }

        const debounce = setTimeout(async () => {
            setSearching(true);
            try {
                if (activeTab === 'node') {
                    const res = await fetch(`https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(searchQuery)}&size=10`);
                    const data = await res.json();
                    const results: SearchResult[] = (data.objects || []).map((obj: any) => ({
                        name: obj.package.name,
                        version: obj.package.version,
                        description: obj.package.description || 'No description provided.',
                        publisher: obj.package.publisher?.username,
                        homepage: obj.package.links?.npm || obj.package.links?.homepage,
                        isInstalled: nodePackages.some((p) => p.name.toLowerCase() === obj.package.name.toLowerCase()),
                    }));
                    setSearchResults(results);
                } else {
                    // Python PyPI search
                    const res = await fetch(`https://pypi.org/pypi/${encodeURIComponent(searchQuery.trim().toLowerCase())}/json`);
                    if (res.ok) {
                        const data = await res.json();
                        setSearchResults([
                            {
                                name: data.info.name,
                                version: data.info.version,
                                description: data.info.summary || 'Python package',
                                publisher: data.info.author,
                                homepage: data.info.project_url || data.info.package_url,
                                isInstalled: pythonPackages.some((p) => p.name.toLowerCase() === data.info.name.toLowerCase()),
                            },
                        ]);
                    } else {
                        setSearchResults([]);
                    }
                }
            } catch {
                setSearchResults([]);
            } finally {
                setSearching(false);
            }
        }, 350);

        return () => clearTimeout(debounce);
    }, [searchQuery, activeTab, nodePackages, pythonPackages]);

    // Install package
    const handleInstallPackage = async (pkgName: string, pkgVersion?: string) => {
        setActionLoading(pkgName);
        clearFlashes('packages');

        try {
            if (activeTab === 'node') {
                const currentPkg = packageJson || {
                    name: 'bot-app',
                    version: '1.0.0',
                    main: 'index.js',
                    dependencies: {},
                };

                const updatedDependencies = {
                    ...(currentPkg.dependencies || {}),
                    [pkgName]: pkgVersion ? `^${pkgVersion}` : '^latest',
                };

                const updatedPkg = {
                    ...currentPkg,
                    dependencies: updatedDependencies,
                };

                const jsonString = JSON.stringify(updatedPkg, null, 2);
                await saveFileContents(uuid, 'package.json', jsonString);
                setPackageJson(updatedPkg);
                await loadInstalledPackages();
            } else {
                // Python requirements.txt
                const newRequirement = pkgVersion && pkgVersion !== 'latest' ? `${pkgName}==${pkgVersion}` : pkgName;
                const existingLines = requirementsTxt ? requirementsTxt.split('\n').filter((l) => l.trim().length > 0) : [];
                
                // Replace or append
                const filtered = existingLines.filter((l) => !l.toLowerCase().startsWith(pkgName.toLowerCase()));
                filtered.push(newRequirement);

                const finalTxt = filtered.join('\n') + '\n';
                await saveFileContents(uuid, 'requirements.txt', finalTxt);
                setRequirementsTxt(finalTxt);
                await loadInstalledPackages();
            }

            addFlash({
                key: 'packages',
                type: 'success',
                message: `Package "${pkgName}" added to dependency file successfully!`,
            });
        } catch (error: any) {
            addFlash({
                key: 'packages',
                type: 'error',
                message: error.message || 'Failed to install package.',
            });
        } finally {
            setActionLoading(null);
        }
    };

    // Uninstall package
    const handleUninstallPackage = async (pkgName: string) => {
        setActionLoading(pkgName);
        clearFlashes('packages');

        try {
            if (activeTab === 'node' && packageJson) {
                const updatedDeps = { ...(packageJson.dependencies || {}) };
                const updatedDevDeps = { ...(packageJson.devDependencies || {}) };
                delete updatedDeps[pkgName];
                delete updatedDevDeps[pkgName];

                const updatedPkg = {
                    ...packageJson,
                    dependencies: updatedDeps,
                    devDependencies: updatedDevDeps,
                };

                const jsonString = JSON.stringify(updatedPkg, null, 2);
                await saveFileContents(uuid, 'package.json', jsonString);
                setPackageJson(updatedPkg);
                await loadInstalledPackages();
            } else if (activeTab === 'python') {
                const lines = requirementsTxt.split('\n').filter((l) => {
                    const trimmed = l.trim().toLowerCase();
                    return trimmed && !trimmed.startsWith(pkgName.toLowerCase());
                });

                const finalTxt = lines.join('\n') + '\n';
                await saveFileContents(uuid, 'requirements.txt', finalTxt);
                setRequirementsTxt(finalTxt);
                await loadInstalledPackages();
            }

            addFlash({
                key: 'packages',
                type: 'success',
                message: `Package "${pkgName}" removed from dependencies.`,
            });
        } catch (error: any) {
            addFlash({
                key: 'packages',
                type: 'error',
                message: error.message || 'Failed to uninstall package.',
            });
        } finally {
            setActionLoading(null);
        }
    };

    return (
        <ServerContentBlock title={'Package & Dependency Manager'}>
            <div className="flex flex-col gap-6">
                {/* Header Card */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-gray-700/60 to-gray-800/80 border border-gray-600/50 backdrop-blur-md">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/20 text-primary border border-primary/30 rounded-xl">
                            <LuPackage className="text-2xl" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                                Visual Package Manager
                                <span className="text-xs bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-semibold">
                                    NPM & PyPI
                                </span>
                            </h2>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Search, install, update, and manage dependencies without editing files manually.
                            </p>
                        </div>
                    </div>

                    {/* Runtime Tab Toggles */}
                    <div className="flex items-center gap-2 bg-gray-800/80 p-1.5 rounded-xl border border-gray-600/50">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('node');
                                setSearchQuery('');
                            }}
                            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold duration-200 ${
                                activeTab === 'node'
                                    ? 'bg-primary text-white shadow-md'
                                    : 'text-gray-300 hover:text-white'
                            }`}
                        >
                            <FaNodeJs className="text-sm text-green-400" /> Node.js (NPM)
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('python');
                                setSearchQuery('');
                            }}
                            className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-semibold duration-200 ${
                                activeTab === 'python'
                                    ? 'bg-primary text-white shadow-md'
                                    : 'text-gray-300 hover:text-white'
                            }`}
                        >
                            <FaPython className="text-sm text-yellow-400" /> Python (PyPI)
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center p-12">
                        <Spinner size="large" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Left Column: Search & Registry Browser */}
                        <div className="lg:col-span-7 flex flex-col gap-4">
                            <div className="bg-gray-700/50 border border-gray-600/50 rounded-2xl p-5 backdrop-blur-md">
                                <h3 className="text-sm font-bold text-gray-200 mb-3 flex items-center gap-2">
                                    <LuSearch className="text-primary" /> Search {activeTab === 'node' ? 'NPM Registry' : 'PyPI Packages'}
                                </h3>

                                <div className="relative">
                                    <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder={
                                            activeTab === 'node'
                                                ? 'Search NPM packages (e.g. discord.js, express, dotenv, axios)...'
                                                : 'Search Python packages (e.g. discord.py, requests, flask, colorama)...'
                                        }
                                        className="w-full pl-9 pr-4 py-2.5 bg-gray-800 border border-gray-600/60 rounded-xl text-xs text-gray-100 focus:outline-none focus:border-primary duration-200"
                                    />
                                </div>

                                {/* Search Results */}
                                <div className="mt-4 flex flex-col gap-2.5 max-h-[420px] overflow-y-auto">
                                    {searching ? (
                                        <div className="text-center py-8 text-xs text-gray-400">Searching registry...</div>
                                    ) : searchResults.length > 0 ? (
                                        searchResults.map((pkg) => (
                                            <div
                                                key={pkg.name}
                                                className="p-3.5 bg-gray-800/80 rounded-xl border border-gray-600/40 flex items-center justify-between gap-3 hover:border-gray-500 duration-150"
                                            >
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-xs text-gray-100 truncate">{pkg.name}</span>
                                                        <span className="text-[10px] bg-gray-700 text-gray-300 px-1.5 py-0.5 rounded font-mono">
                                                            v{pkg.version}
                                                        </span>
                                                        {pkg.isInstalled && (
                                                            <span className="text-[10px] bg-green-500/20 text-green-400 border border-green-500/30 px-1.5 py-0.5 rounded font-semibold flex items-center gap-1">
                                                                <LuCheck className="text-[10px]" /> Installed
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[11px] text-gray-400 truncate mt-1">{pkg.description}</p>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    {pkg.homepage && (
                                                        <a
                                                            href={pkg.homepage}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="p-2 text-gray-400 hover:text-gray-200 rounded-lg hover:bg-gray-700/50 duration-150"
                                                            title="View package homepage"
                                                        >
                                                            <LuExternalLink className="text-sm" />
                                                        </a>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => handleInstallPackage(pkg.name, pkg.version)}
                                                        disabled={actionLoading === pkg.name || pkg.isInstalled}
                                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold duration-150 ${
                                                            pkg.isInstalled
                                                                ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                                                                : 'bg-primary hover:bg-primary-hover text-white shadow-sm'
                                                        }`}
                                                    >
                                                        <LuDownload className="text-xs" />
                                                        {actionLoading === pkg.name ? 'Adding...' : pkg.isInstalled ? 'Added' : 'Install'}
                                                    </button>
                                                </div>
                                            </div>
                                        ))
                                    ) : searchQuery.length >= 2 ? (
                                        <div className="text-center py-8 text-xs text-gray-400 flex flex-col items-center gap-3">
                                            <p>No registry results found for &ldquo;{searchQuery}&rdquo;</p>
                                            <button
                                                type="button"
                                                onClick={() => handleInstallPackage(searchQuery.trim())}
                                                disabled={actionLoading === searchQuery.trim()}
                                                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-white shadow-sm duration-150"
                                            >
                                                <LuDownload className="text-xs" />
                                                Install &ldquo;{searchQuery.trim()}&rdquo; as dependency
                                            </button>
                                        </div>
                                    ) : (
                                        /* Popular Recommendations */
                                        <div className="text-center py-8 text-xs text-gray-400 flex flex-col items-center gap-2">
                                            <LuSparkles className="text-2xl text-primary" />
                                            <p className="font-semibold text-gray-300">Search any package to install</p>
                                            <p className="text-[11px]">Type a package name above to browse official registry.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Installed Packages */}
                        <div className="lg:col-span-5 flex flex-col gap-4">
                            <div className="bg-gray-700/50 border border-gray-600/50 rounded-2xl p-5 backdrop-blur-md">
                                <div className="flex justify-between items-center mb-3">
                                    <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                                        <LuLayers className="text-primary" /> Installed {activeTab === 'node' ? 'Dependencies' : 'Requirements'}
                                    </h3>
                                    <span className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded-full font-mono">
                                        {activeTab === 'node' ? nodePackages.length : pythonPackages.length} packages
                                    </span>
                                </div>

                                <div className="flex flex-col gap-2 max-h-[460px] overflow-y-auto">
                                    {(activeTab === 'node' ? nodePackages : pythonPackages).length === 0 ? (
                                        <div className="text-center py-12 text-xs text-gray-400">
                                            No {activeTab === 'node' ? 'package.json' : 'requirements.txt'} dependencies found.
                                        </div>
                                    ) : (
                                        (activeTab === 'node' ? nodePackages : pythonPackages).map((pkg) => (
                                            <div
                                                key={pkg.name}
                                                className="p-3 bg-gray-800/80 rounded-xl border border-gray-600/30 flex items-center justify-between gap-2 hover:border-gray-500 duration-150"
                                            >
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-xs text-gray-100 truncate">{pkg.name}</span>
                                                        {pkg.isDev && (
                                                            <span className="text-[9px] bg-yellow-500/20 text-yellow-400 px-1.5 py-0.2 rounded">
                                                                dev
                                                            </span>
                                                        )}
                                                    </div>
                                                    <span className="text-[11px] font-mono text-primary">{pkg.version}</span>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleUninstallPackage(pkg.name)}
                                                    disabled={actionLoading === pkg.name}
                                                    className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg duration-150"
                                                    title="Remove package from dependencies"
                                                >
                                                    <LuTrash2 className="text-sm" />
                                                </button>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ServerContentBlock>
    );
};
