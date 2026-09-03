import React, { useState, useEffect, useMemo } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import Spinner from '@/components/elements/Spinner';
import useFlash from '@/plugins/useFlash';
import getFileContents from '@/api/server/files/getFileContents';
import saveFileContents from '@/api/server/files/saveFileContents';
import { 
    LuKey, LuEye, LuEyeOff, LuPlus, LuTrash2, LuSave, LuCopy, LuCheck, 
    LuFileCode, LuLayoutList, LuSearch, LuShieldCheck, LuAlertTriangle, LuSparkles
} from 'react-icons/lu';
import styled from 'styled-components/macro';
import tw from 'twin.macro';

interface EnvEntry {
    id: string;
    key: string;
    value: string;
    isComment?: boolean;
    commentText?: string;
    isRevealed?: boolean;
}

const isSensitiveKey = (key: string): boolean => {
    const upper = key.toUpperCase();
    return (
        upper.includes('TOKEN') ||
        upper.includes('SECRET') ||
        upper.includes('KEY') ||
        upper.includes('PASS') ||
        upper.includes('AUTH') ||
        upper.includes('PRIVATE') ||
        upper.includes('DATABASE') ||
        upper.includes('MONGO') ||
        upper.includes('REDIS') ||
        upper.includes('WEBHOOK')
    );
};

const parseEnvContent = (content: string): EnvEntry[] => {
    const lines = content.split(/\r?\n/);
    const entries: EnvEntry[] = [];

    lines.forEach((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return;

        if (trimmed.startsWith('#')) {
            entries.push({
                id: `comment_${index}_${Date.now()}`,
                key: '',
                value: '',
                isComment: true,
                commentText: trimmed.substring(1).trim(),
            });
            return;
        }

        const eqIdx = line.indexOf('=');
        if (eqIdx !== -1) {
            const key = line.substring(0, eqIdx).trim();
            let value = line.substring(eqIdx + 1).trim();

            // Strip enclosing quotes if present
            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                value = value.substring(1, value.length - 1);
            }

            entries.push({
                id: `entry_${index}_${Date.now()}`,
                key,
                value,
                isRevealed: !isSensitiveKey(key),
            });
        }
    });

    return entries;
};

const serializeEnvEntries = (entries: EnvEntry[]): string => {
    return entries
        .map((entry) => {
            if (entry.isComment) {
                return `# ${entry.commentText ?? ''}`;
            }
            if (!entry.key.trim()) return null;

            // Quote value if it contains spaces or special characters
            const val = entry.value;
            const needsQuotes = val.includes(' ') || val.includes('#') || val.includes('\n') || val.includes('"');
            const safeVal = needsQuotes ? `"${val.replace(/"/g, '\\"')}"` : val;

            return `${entry.key.trim()}=${safeVal}`;
        })
        .filter(Boolean)
        .join('\n') + '\n';
};

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isRawMode, setIsRawMode] = useState(false);
    const [rawContent, setRawContent] = useState('');
    const [entries, setEntries] = useState<EnvEntry[]>([]);
    const [search, setSearch] = useState('');
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // New variable state
    const [newKey, setNewKey] = useState('');
    const [newValue, setNewValue] = useState('');

    const loadEnvFile = async () => {
        setLoading(true);
        clearFlashes('env');
        try {
            const content = await getFileContents(uuid, '.env');
            setRawContent(content);
            setEntries(parseEnvContent(content));
        } catch (error: any) {
            // If .env does not exist yet, initialize with empty structure
            setRawContent('');
            setEntries([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadEnvFile();
    }, [uuid]);

    const handleSave = async (contentToSave?: string) => {
        setSaving(true);
        clearFlashes('env');
        const finalContent = contentToSave ?? (isRawMode ? rawContent : serializeEnvEntries(entries));

        try {
            await saveFileContents(uuid, '.env', finalContent);
            setRawContent(finalContent);
            if (isRawMode) {
                setEntries(parseEnvContent(finalContent));
            }
            addFlash({
                key: 'env',
                type: 'success',
                message: '.env secrets saved successfully to server volume.',
            });
        } catch (error: any) {
            addFlash({
                key: 'env',
                type: 'error',
                message: error.message || 'Failed to save .env file.',
            });
        } finally {
            setSaving(false);
        }
    };

    const toggleReveal = (id: string) => {
        setEntries((prev) =>
            prev.map((e) => (e.id === id ? { ...e, isRevealed: !e.isRevealed } : e))
        );
    };

    const updateEntry = (id: string, field: 'key' | 'value', val: string) => {
        setEntries((prev) =>
            prev.map((e) => (e.id === id ? { ...e, [field]: val } : e))
        );
    };

    const deleteEntry = (id: string) => {
        setEntries((prev) => prev.filter((e) => e.id !== id));
    };

    const handleAddEntry = () => {
        if (!newKey.trim()) return;
        const entry: EnvEntry = {
            id: `entry_${Date.now()}`,
            key: newKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
            value: newValue,
            isRevealed: !isSensitiveKey(newKey),
        };
        setEntries((prev) => [...prev, entry]);
        setNewKey('');
        setNewValue('');
    };

    const copyToClipboard = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const filteredEntries = useMemo(() => {
        if (!search) return entries;
        const s = search.toLowerCase();
        return entries.filter(
            (e) => e.key.toLowerCase().includes(s) || (!e.isComment && e.value.toLowerCase().includes(s))
        );
    }, [entries, search]);

    return (
        <ServerContentBlock title={'.env & Secrets Manager'}>
            <div className="flex flex-col gap-6">
                {/* Header Banner */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-gray-700/60 to-gray-800/80 border border-gray-600/50 backdrop-blur-md">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/20 text-primary border border-primary/30 rounded-xl">
                            <LuKey className="text-2xl" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                                Environment (.env) Secrets Manager
                                <span className="text-xs bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-semibold">
                                    Secure
                                </span>
                            </h2>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Manage bot tokens, API keys, database URLs, and environment variables safely with masked values.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                if (!isRawMode) {
                                    setRawContent(serializeEnvEntries(entries));
                                } else {
                                    setEntries(parseEnvContent(rawContent));
                                }
                                setIsRawMode(!isRawMode);
                            }}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-gray-600/50 hover:bg-gray-600 text-gray-200 border border-gray-500/50 duration-200"
                        >
                            {isRawMode ? <LuLayoutList className="text-sm" /> : <LuFileCode className="text-sm" />}
                            {isRawMode ? 'Visual Table' : 'Raw Editor'}
                        </button>

                        <button
                            type="button"
                            onClick={() => handleSave()}
                            disabled={saving || loading}
                            className="flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-white duration-200 disabled:opacity-50 shadow-lg shadow-primary/25"
                        >
                            <LuSave className="text-sm" />
                            {saving ? 'Saving...' : 'Save Secrets'}
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center p-12">
                        <Spinner size="large" />
                    </div>
                ) : isRawMode ? (
                    /* Raw Editor Mode */
                    <div className="bg-gray-700/50 border border-gray-600/60 rounded-2xl p-5 backdrop-blur-md">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-xs font-semibold text-gray-300">Raw .env File Content</span>
                            <span className="text-xs text-gray-400">Directly edit raw key-value pairs</span>
                        </div>
                        <textarea
                            value={rawContent}
                            onChange={(e) => setRawContent(e.target.value)}
                            rows={16}
                            className="w-full font-mono text-sm bg-gray-800 text-gray-100 p-4 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none leading-relaxed duration-200"
                            placeholder="DISCORD_TOKEN=your_token_here&#10;PORT=3000&#10;DATABASE_URL=mongodb://..."
                        />
                    </div>
                ) : (
                    /* Visual Table Mode */
                    <div className="flex flex-col gap-4">
                        {/* Search & Stats Bar */}
                        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
                            <div className="relative w-full sm:w-80">
                                <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search secret keys..."
                                    className="w-full pl-9 pr-4 py-2 bg-gray-700/60 border border-gray-600/50 rounded-xl text-xs text-gray-200 focus:outline-none focus:border-primary duration-200"
                                />
                            </div>

                            <div className="flex items-center gap-2 text-xs text-gray-400">
                                <LuShieldCheck className="text-primary text-sm" />
                                <span>{entries.filter((e) => !e.isComment).length} Environment Variables Active</span>
                            </div>
                        </div>

                        {/* Variables List */}
                        <div className="bg-gray-700/40 border border-gray-600/50 rounded-2xl overflow-hidden backdrop-blur-md divide-y divide-gray-600/40">
                            {filteredEntries.length === 0 ? (
                                <div className="text-center py-12 text-gray-400 flex flex-col items-center gap-2">
                                    <LuKey className="text-3xl text-gray-500" />
                                    <p className="text-sm font-semibold text-gray-300">No environment variables found</p>
                                    <p className="text-xs">Add your first variable below or switch to Raw Editor.</p>
                                </div>
                            ) : (
                                filteredEntries.map((entry) =>
                                    entry.isComment ? (
                                        <div key={entry.id} className="p-3.5 bg-gray-800/40 text-xs text-gray-400 italic flex items-center gap-2 font-mono">
                                            <span>#</span>
                                            <span>{entry.commentText}</span>
                                        </div>
                                    ) : (
                                        <div key={entry.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-gray-700/30 duration-150">
                                            {/* Key Input */}
                                            <div className="md:w-1/3">
                                                <input
                                                    type="text"
                                                    value={entry.key}
                                                    onChange={(e) => updateEntry(entry.id, 'key', e.target.value)}
                                                    className="w-full font-mono text-xs font-bold text-primary bg-gray-800/80 px-3 py-2 rounded-lg border border-gray-600/40 focus:border-primary focus:outline-none duration-150"
                                                    placeholder="KEY_NAME"
                                                />
                                            </div>

                                            {/* Value Input + Masking */}
                                            <div className="flex-1 relative flex items-center">
                                                <input
                                                    type={entry.isRevealed ? 'text' : 'password'}
                                                    value={entry.value}
                                                    onChange={(e) => updateEntry(entry.id, 'value', e.target.value)}
                                                    className="w-full font-mono text-xs text-gray-200 bg-gray-800/80 pl-3 pr-20 py-2 rounded-lg border border-gray-600/40 focus:border-primary focus:outline-none duration-150"
                                                    placeholder="Secret value..."
                                                />

                                                <div className="absolute right-2 flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleReveal(entry.id)}
                                                        className="p-1 text-gray-400 hover:text-gray-200 duration-150"
                                                        title={entry.isRevealed ? 'Hide secret' : 'Reveal secret'}
                                                    >
                                                        {entry.isRevealed ? <LuEyeOff className="text-sm" /> : <LuEye className="text-sm" />}
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => copyToClipboard(entry.value, entry.id)}
                                                        className="p-1 text-gray-400 hover:text-gray-200 duration-150"
                                                        title="Copy value"
                                                    >
                                                        {copiedId === entry.id ? <LuCheck className="text-sm text-green-400" /> : <LuCopy className="text-sm" />}
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Delete Action */}
                                            <div className="flex items-center justify-end">
                                                <button
                                                    type="button"
                                                    onClick={() => deleteEntry(entry.id)}
                                                    className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg duration-150"
                                                    title="Delete variable"
                                                >
                                                    <LuTrash2 className="text-sm" />
                                                </button>
                                            </div>
                                        </div>
                                    )
                                )
                            )}
                        </div>

                        {/* Add New Variable Card */}
                        <div className="p-5 rounded-2xl bg-gradient-to-r from-gray-800/80 to-gray-700/60 border border-gray-600/50 backdrop-blur-md">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300 mb-3 flex items-center gap-2">
                                <LuPlus className="text-primary" /> Add New Environment Variable
                            </h3>

                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                                <div className="md:col-span-4">
                                    <input
                                        type="text"
                                        value={newKey}
                                        onChange={(e) => setNewKey(e.target.value)}
                                        placeholder="VARIABLE_NAME (e.g. DISCORD_TOKEN)"
                                        className="w-full font-mono text-xs font-semibold text-gray-100 bg-gray-800 px-3 py-2.5 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                                    />
                                </div>

                                <div className="md:col-span-6">
                                    <input
                                        type="text"
                                        value={newValue}
                                        onChange={(e) => setNewValue(e.target.value)}
                                        placeholder="Value (e.g. MTMxOD... or mongodb+srv://...)"
                                        className="w-full font-mono text-xs text-gray-100 bg-gray-800 px-3 py-2.5 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleAddEntry();
                                        }}
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <button
                                        type="button"
                                        onClick={handleAddEntry}
                                        disabled={!newKey.trim()}
                                        className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl text-xs font-semibold bg-primary hover:bg-primary-hover text-white duration-150 disabled:opacity-50"
                                    >
                                        <LuPlus /> Add
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ServerContentBlock>
    );
};
