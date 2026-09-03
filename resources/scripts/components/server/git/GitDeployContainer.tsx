import React, { useState, useEffect } from 'react';
import { ServerContext } from '@/state/server';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import Spinner from '@/components/elements/Spinner';
import useFlash from '@/plugins/useFlash';
import getGitSettings, { GitSettings } from '@/api/server/git/getGitSettings';
import saveGitSettings from '@/api/server/git/saveGitSettings';
import deployGit from '@/api/server/git/deployGit';
import { 
    LuGitBranch, LuSave, LuCloudUpload, LuKey, LuCopy, LuCheck, 
    LuRotateCw, LuShieldCheck, LuTerminal, LuExternalLink, LuGitPullRequest, LuHelpCircle 
} from 'react-icons/lu';
import { FaGithub } from 'react-icons/fa';

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deploying, setDeploying] = useState(false);
    const [copiedField, setCopiedField] = useState<string | null>(null);

    const [settings, setSettings] = useState<GitSettings | null>(null);
    const [repoUrl, setRepoUrl] = useState('');
    const [branch, setBranch] = useState('main');
    const [accessToken, setAccessToken] = useState('');
    const [autoInstall, setAutoInstall] = useState(true);
    const [autoRestart, setAutoRestart] = useState(true);
    const [customCommand, setCustomCommand] = useState('');

    const loadSettings = async () => {
        setLoading(true);
        clearFlashes('git');
        try {
            const data = await getGitSettings(uuid);
            setSettings(data);
            setRepoUrl(data.repo_url || '');
            setBranch(data.branch || 'main');
            setAutoInstall(data.auto_install);
            setAutoRestart(data.auto_restart);
            setCustomCommand(data.custom_command || '');
        } catch (error: any) {
            addFlash({
                key: 'git',
                type: 'error',
                message: error.message || 'Failed to load Git configuration.',
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSettings();
    }, [uuid]);

    const handleSave = async () => {
        setSaving(true);
        clearFlashes('git');
        try {
            const data = await saveGitSettings(uuid, {
                repo_url: repoUrl,
                branch,
                access_token: accessToken || undefined,
                auto_install: autoInstall,
                auto_restart: autoRestart,
                custom_command: customCommand,
            });
            setSettings(data);
            setAccessToken(''); // clear raw input after save
            addFlash({
                key: 'git',
                type: 'success',
                message: 'Git deployment settings saved successfully!',
            });
        } catch (error: any) {
            addFlash({
                key: 'git',
                type: 'error',
                message: error.message || 'Failed to save Git settings.',
            });
        } finally {
            setSaving(false);
        }
    };

    const handleDeploy = async () => {
        setDeploying(true);
        clearFlashes('git');
        try {
            const res = await deployGit(uuid);
            addFlash({
                key: 'git',
                type: res.success ? 'success' : 'error',
                message: res.message,
            });
            await loadSettings();
        } catch (error: any) {
            addFlash({
                key: 'git',
                type: 'error',
                message: error.message || 'Deployment execution failed.',
            });
        } finally {
            setDeploying(false);
        }
    };

    const copyText = (text: string, field: string) => {
        navigator.clipboard.writeText(text);
        setCopiedField(field);
        setTimeout(() => setCopiedField(null), 2000);
    };

    return (
        <ServerContentBlock title={'Git Auto-Deploy & Private Repo Sync'}>
            <div className="flex flex-col gap-6">
                {/* Header Banner */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-gray-700/60 to-gray-800/80 border border-gray-600/50 backdrop-blur-md">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-primary/20 text-primary border border-primary/30 rounded-xl">
                            <FaGithub className="text-2xl" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                                Git Auto-Deploy & Sync
                                <span className="text-xs bg-primary/20 text-primary border border-primary/30 px-2 py-0.5 rounded-full font-semibold">
                                    Private & Public
                                </span>
                            </h2>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Link private or public GitHub repositories, deploy on git push with webhooks, or trigger 1-click updates.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={handleDeploy}
                            disabled={deploying || !repoUrl.trim()}
                            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/25 duration-200 disabled:opacity-50"
                        >
                            <LuCloudUpload className="text-sm" />
                            {deploying ? 'Deploying...' : 'Pull & Deploy Now'}
                        </button>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center p-12">
                        <Spinner size="large" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* Configuration Form */}
                        <div className="lg:col-span-7 flex flex-col gap-5">
                            <div className="bg-gray-700/50 border border-gray-600/50 rounded-2xl p-5 backdrop-blur-md space-y-4">
                                <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2 border-b border-gray-600/40 pb-3">
                                    <LuGitBranch className="text-primary" /> Repository Configuration
                                </h3>

                                {/* Repository URL */}
                                <div>
                                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                                        GitHub Repository URL
                                    </label>
                                    <input
                                        type="text"
                                        value={repoUrl}
                                        onChange={(e) => setRepoUrl(e.target.value)}
                                        placeholder="https://github.com/username/my-bot.git"
                                        className="w-full font-mono text-xs text-gray-100 bg-gray-800 px-3.5 py-2.5 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                                    />
                                    <p className="text-[11px] text-gray-400 mt-1">
                                        Works with public repos or private repos (when Access Token is provided below).
                                    </p>
                                </div>

                                {/* Branch */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                                            Branch to Deploy
                                        </label>
                                        <input
                                            type="text"
                                            value={branch}
                                            onChange={(e) => setBranch(e.target.value)}
                                            placeholder="main"
                                            className="w-full font-mono text-xs text-gray-100 bg-gray-800 px-3.5 py-2.5 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                                            GitHub Access Token (PAT)
                                        </label>
                                        <input
                                            type="password"
                                            value={accessToken}
                                            onChange={(e) => setAccessToken(e.target.value)}
                                            placeholder={settings?.has_token ? settings.masked_token : 'ghp_... or github_pat_...'}
                                            className="w-full font-mono text-xs text-gray-100 bg-gray-800 px-3.5 py-2.5 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                                        />
                                    </div>
                                </div>

                                {/* Custom Command */}
                                <div>
                                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                                        Custom Post-Deploy Command (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        value={customCommand}
                                        onChange={(e) => setCustomCommand(e.target.value)}
                                        placeholder="npm run build || python setup.py build"
                                        className="w-full font-mono text-xs text-gray-100 bg-gray-800 px-3.5 py-2.5 rounded-xl border border-gray-600/60 focus:border-primary focus:outline-none duration-150"
                                    />
                                </div>

                                {/* Toggles */}
                                <div className="pt-2 border-t border-gray-600/40 space-y-3">
                                    <label className="flex items-center justify-between cursor-pointer">
                                        <div>
                                            <span className="text-xs font-semibold text-gray-200">Auto-Install Dependencies</span>
                                            <p className="text-[11px] text-gray-400">
                                                Automatically runs npm install or pip install after pulling code.
                                            </p>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={autoInstall}
                                            onChange={(e) => setAutoInstall(e.target.checked)}
                                            className="w-4 h-4 accent-primary rounded cursor-pointer"
                                        />
                                    </label>

                                    <label className="flex items-center justify-between cursor-pointer">
                                        <div>
                                            <span className="text-xs font-semibold text-gray-200">Auto-Restart Server</span>
                                            <p className="text-[11px] text-gray-400">
                                                Restarts your bot process immediately after successful deployment.
                                            </p>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={autoRestart}
                                            onChange={(e) => setAutoRestart(e.target.checked)}
                                            className="w-4 h-4 accent-primary rounded cursor-pointer"
                                        />
                                    </label>
                                </div>

                                <div className="pt-3">
                                    <button
                                        type="button"
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-md duration-200 disabled:opacity-50"
                                    >
                                        <LuSave />
                                        {saving ? 'Saving...' : 'Save Settings'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Webhooks & Status */}
                        <div className="lg:col-span-5 flex flex-col gap-5">
                            {/* Webhook Card */}
                            <div className="bg-gray-700/50 border border-gray-600/50 rounded-2xl p-5 backdrop-blur-md space-y-4">
                                <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2 border-b border-gray-600/40 pb-3">
                                    <LuGitPullRequest className="text-primary" /> GitHub Webhook Setup
                                </h3>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-300 mb-1">Payload URL</label>
                                    <div className="relative flex items-center">
                                        <input
                                            type="text"
                                            readOnly
                                            value={settings?.webhook_url || ''}
                                            className="w-full font-mono text-[11px] text-gray-300 bg-gray-800 pr-9 pl-3 py-2 rounded-lg border border-gray-600/50"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => copyText(settings?.webhook_url || '', 'url')}
                                            className="absolute right-2 text-gray-400 hover:text-gray-200"
                                            title="Copy Webhook URL"
                                        >
                                            {copiedField === 'url' ? <LuCheck className="text-green-400" /> : <LuCopy />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-gray-300 mb-1">Webhook Secret</label>
                                    <div className="relative flex items-center">
                                        <input
                                            type="text"
                                            readOnly
                                            value={settings?.webhook_secret || ''}
                                            className="w-full font-mono text-[11px] text-gray-300 bg-gray-800 pr-9 pl-3 py-2 rounded-lg border border-gray-600/50"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => copyText(settings?.webhook_secret || '', 'secret')}
                                            className="absolute right-2 text-gray-400 hover:text-gray-200"
                                            title="Copy Secret"
                                        >
                                            {copiedField === 'secret' ? <LuCheck className="text-green-400" /> : <LuCopy />}
                                        </button>
                                    </div>
                                </div>

                                <div className="p-3 bg-gray-800/70 rounded-xl border border-gray-600/30 text-[11px] text-gray-400 space-y-1.5">
                                    <p className="font-semibold text-gray-200 flex items-center gap-1">
                                        <LuHelpCircle className="text-primary" /> Setup in GitHub:
                                    </p>
                                    <ol className="list-decimal list-inside space-y-1 text-gray-300">
                                        <li>Go to GitHub Repository &rarr; <strong>Settings &rarr; Webhooks</strong>.</li>
                                        <li>Click <strong>Add webhook</strong>.</li>
                                        <li>Paste the <strong>Payload URL</strong> and <strong>Secret</strong> above.</li>
                                        <li>Select <strong>application/json</strong> as content type.</li>
                                        <li>Save webhook &rarr; Now every <code>git push</code> auto-deploys!</li>
                                    </ol>
                                </div>
                            </div>

                            {/* Status Card */}
                            <div className="bg-gray-700/50 border border-gray-600/50 rounded-2xl p-5 backdrop-blur-md">
                                <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2 mb-3">
                                    <LuShieldCheck className="text-primary" /> Deployment Status
                                </h3>

                                <div className="flex items-center justify-between text-xs py-2 border-b border-gray-600/40">
                                    <span className="text-gray-400">Last Deploy Status</span>
                                    <span
                                        className={`font-semibold capitalize px-2 py-0.5 rounded-full ${
                                            settings?.last_deploy_status === 'success'
                                                ? 'bg-green-500/20 text-green-400'
                                                : settings?.last_deploy_status === 'failed'
                                                ? 'bg-red-500/20 text-red-400'
                                                : 'bg-gray-800 text-gray-400'
                                        }`}
                                    >
                                        {settings?.last_deploy_status || 'Never deployed'}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-xs py-2">
                                    <span className="text-gray-400">Last Deployed At</span>
                                    <span className="text-gray-200 font-mono text-[11px]">
                                        {settings?.last_deployed_at
                                            ? new Date(settings.last_deployed_at).toLocaleString()
                                            : 'N/A'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ServerContentBlock>
    );
};
