import React, { useState, useRef } from 'react';
import Modal from '@/components/elements/Modal';
import { Button } from '@/components/elements/button/index';
import Spinner from '@/components/elements/Spinner';
import useFlash from '@/plugins/useFlash';
import { ServerContext } from '@/state/server';
import http from '@/api/http';
import setServerPowerState from '@/api/server/setServerPowerState';
import { LuImage, LuUpload, LuCheck, LuAlertCircle, LuRotateCcw, LuCrop, LuRefreshCw } from 'react-icons/lu';

interface Props {
    visible: boolean;
    onDismissed: () => void;
    onUploaded?: () => void;
}

export default ({ visible, onDismissed, onUploaded }: Props) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addFlash, clearFlashes } = useFlash();

    const [file, setFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
    const [dimensionError, setDimensionError] = useState<string | null>(null);

    const [uploading, setUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState(false);
    const [isRestarting, setIsRestarting] = useState(false);

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const resetState = () => {
        setFile(null);
        setPreviewUrl(null);
        setImageDimensions(null);
        setDimensionError(null);
        setUploadSuccess(false);
        setIsRestarting(false);
    };

    const handleFileSelected = (selectedFile: File) => {
        if (!selectedFile.type.startsWith('image/')) {
            setDimensionError('Please select a valid image file (PNG, JPG, WEBP).');
            return;
        }

        resetState();
        setFile(selectedFile);

        const url = URL.createObjectURL(selectedFile);
        setPreviewUrl(url);

        const img = new Image();
        img.onload = () => {
            const width = img.naturalWidth;
            const height = img.naturalHeight;
            setImageDimensions({ width, height });

            if (width !== 64 || height !== 64) {
                setDimensionError(`Image dimensions are ${width}x${height}px. Minecraft server icons MUST be exactly 64x64 pixels. Please resize the image or use the Auto-Resize tool below.`);
            } else {
                setDimensionError(null);
            }
        };
        img.src = url;
    };

    const handleAutoResize = () => {
        if (!previewUrl) return;

        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = 64;
            canvas.height = 64;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Crop from center and scale
            const size = Math.min(img.naturalWidth, img.naturalHeight);
            const startX = (img.naturalWidth - size) / 2;
            const startY = (img.naturalHeight - size) / 2;

            ctx.drawImage(img, startX, startY, size, size, 0, 0, 64, 64);

            canvas.toBlob((blob) => {
                if (!blob) return;
                const resizedFile = new File([blob], 'server-icon.png', { type: 'image/png' });
                setFile(resizedFile);
                setPreviewUrl(URL.createObjectURL(blob));
                setImageDimensions({ width: 64, height: 64 });
                setDimensionError(null);
            }, 'image/png');
        };
        img.src = previewUrl;
    };

    const handleUpload = async () => {
        if (!file) return;

        if (imageDimensions?.width !== 64 || imageDimensions?.height !== 64) {
            setDimensionError('Please resize the image to 64x64 pixels before uploading.');
            return;
        }

        setUploading(true);
        clearFlashes('server-icon');

        try {
            // Get upload URL from Wings
            const { data } = await http.get(`/api/client/servers/${uuid}/files/upload`);
            const uploadUrl = data.attributes.url;

            // Prepare multipart form with target name 'server-icon.png'
            const formData = new FormData();
            formData.append('files', file, 'server-icon.png');

            await http.post(`${uploadUrl}&directory=%2F`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            setUploadSuccess(true);
            addFlash({
                key: 'files',
                type: 'success',
                message: 'server-icon.png uploaded to root directory successfully! Restart your server to update the icon in Minecraft.',
            });

            if (onUploaded) onUploaded();
        } catch (error: any) {
            setDimensionError(error.message || 'Failed to upload server icon.');
        } finally {
            setUploading(false);
        }
    };

    const handleRestart = async () => {
        setIsRestarting(true);
        try {
            await setServerPowerState(uuid, 'restart');
            addFlash({
                key: 'files',
                type: 'success',
                message: 'Server restart signal sent! The new icon will appear shortly.',
            });
            onDismissed();
        } catch (error: any) {
            setDimensionError('Failed to restart server: ' + (error.message || 'Unknown error'));
        } finally {
            setIsRestarting(false);
        }
    };

    return (
        <Modal
            visible={visible}
            onDismissed={() => {
                resetState();
                onDismissed();
            }}
        >
            <div className="space-y-4">
                <div className="flex items-center gap-3 border-b border-gray-600/40 pb-3">
                    <div className="p-2.5 bg-primary/20 text-primary border border-primary/30 rounded-xl">
                        <LuImage className="text-xl" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-gray-100">Set Minecraft Server Icon</h2>
                        <p className="text-xs text-gray-400">
                            Upload a 64x64 PNG image to display on the Minecraft multiplayer server list.
                        </p>
                    </div>
                </div>

                {/* Upload / Preview Box */}
                {!uploadSuccess ? (
                    <div className="space-y-4">
                        <div
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                                e.preventDefault();
                                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                                    handleFileSelected(e.dataTransfer.files[0]);
                                }
                            }}
                            className="border-2 border-dashed border-gray-600/70 hover:border-primary/70 bg-gray-800/60 hover:bg-gray-800/90 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200"
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png,image/jpeg,image/webp"
                                className="hidden"
                                onChange={(e) => {
                                    if (e.target.files && e.target.files[0]) {
                                        handleFileSelected(e.target.files[0]);
                                    }
                                }}
                            />

                            {previewUrl ? (
                                <div className="flex flex-col items-center gap-2">
                                    <div className="p-2 bg-black/70 rounded-xl border border-gray-600/50 shadow-inner">
                                        <img
                                            src={previewUrl}
                                            alt="Server Icon Preview"
                                            className="w-16 h-16 object-contain image-rendering-pixelated rounded"
                                            style={{ imageRendering: 'pixelated' }}
                                        />
                                    </div>
                                    <span className="text-xs text-gray-300 font-mono font-semibold">
                                        {imageDimensions?.width}x{imageDimensions?.height} px
                                    </span>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-center">
                                    <LuUpload className="text-3xl text-gray-400" />
                                    <p className="text-xs font-semibold text-gray-200">
                                        Click to browse or drag & drop icon image
                                    </p>
                                    <p className="text-[11px] text-gray-400">
                                        PNG format, exactly 64x64 pixels required by Minecraft
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Dimension Error & Auto-Resize */}
                        {dimensionError && (
                            <div className="p-3.5 bg-red-500/15 border border-red-500/40 rounded-xl space-y-2">
                                <div className="flex items-start gap-2 text-xs text-red-300 font-medium">
                                    <LuAlertCircle className="text-base text-red-400 shrink-0 mt-0.5" />
                                    <span>{dimensionError}</span>
                                </div>
                                {imageDimensions && (imageDimensions.width !== 64 || imageDimensions.height !== 64) && (
                                    <button
                                        type="button"
                                        onClick={handleAutoResize}
                                        className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-md duration-150"
                                    >
                                        <LuCrop /> Auto-Crop & Resize to 64x64 PNG
                                    </button>
                                )}
                            </div>
                        )}

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <Button.Text type="button" onClick={onDismissed}>
                                Cancel
                            </Button.Text>
                            <button
                                type="button"
                                onClick={handleUpload}
                                disabled={uploading || !file || !!dimensionError}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/25 duration-200 disabled:opacity-50"
                            >
                                <LuUpload />
                                {uploading ? 'Uploading server-icon.png...' : 'Upload as server-icon.png'}
                            </button>
                        </div>
                    </div>
                ) : (
                    /* Success & Restart Screen */
                    <div className="p-6 rounded-2xl bg-green-500/10 border border-green-500/30 text-center space-y-4">
                        <div className="inline-flex p-3 bg-green-500/20 text-green-400 rounded-full border border-green-500/40">
                            <LuCheck className="text-3xl" />
                        </div>
                        <div>
                            <h3 className="text-sm font-bold text-gray-100">server-icon.png Successfully Updated!</h3>
                            <p className="text-xs text-gray-300 mt-1">
                                The icon has been saved to your server root directory. Restart your Minecraft server to refresh the icon in multiplayer.
                            </p>
                        </div>

                        <div className="flex items-center justify-center gap-3 pt-2">
                            <Button.Text type="button" onClick={onDismissed}>
                                Close
                            </Button.Text>
                            <button
                                type="button"
                                onClick={handleRestart}
                                disabled={isRestarting}
                                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-yellow-500 hover:bg-yellow-600 text-gray-950 shadow-lg duration-200 disabled:opacity-50"
                            >
                                <LuRotateCcw className={isRestarting ? 'animate-spin' : ''} />
                                {isRestarting ? 'Restarting Server...' : 'Restart Server Now'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Modal>
    );
};
