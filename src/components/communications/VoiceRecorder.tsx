"use client";

import React, { useState, useRef, useEffect } from "react";
import { Mic, Square, Send, X, Loader2, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUploadThing } from "@/utils/uploadthing";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface VoiceRecorderProps {
    onRecordingComplete: (url: string) => void;
    onRecordStart?: () => void;
    onCancel?: () => void;
    className?: string;
}

export function VoiceRecorder({ onRecordingComplete, onRecordStart, onCancel, className }: VoiceRecorderProps) {
    const [isRecording, setIsRecording] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [duration, setDuration] = useState(0);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const { startUpload } = useUploadThing("chatAttachment", {
        onClientUploadComplete: (res) => {
            setIsUploading(false);
            if (res && res[0]) {
                onRecordingComplete(res[0].url);
                toast.success("Voice note sent");
            }
        },
        onUploadError: (err) => {
            // Suppress the expected "No secret provided" error in development/mock mode
            if (err.message && err.message.includes("No secret provided")) {
                console.warn("UploadThing: Missing keys detected. Switching to Mock Mode (Base64 storage).");
            } else {
                console.error("Upload failed", err);
            }

            // Fallback: Convert to Base64 for persistence (Blob URLs expire)
            if (audioBlob) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    const base64data = reader.result as string;
                    onRecordingComplete(base64data);
                    toast.success("Voice note sent (Mock Mode - Persisted)");
                };
                reader.readAsDataURL(audioBlob);
            } else {
                toast.error(`Failed to upload voice note: ${err.message}`);
            }
            setIsUploading(false);
        },
    });

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            chunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    chunksRef.current.push(e.data);
                }
            };

            mediaRecorderRef.current.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: "audio/webm" });
                setAudioBlob(blob);
                stream.getTracks().forEach((track) => track.stop()); // Stop mic
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
            onRecordStart?.();

            // Timer
            setDuration(0);
            timerRef.current = setInterval(() => {
                setDuration((prev) => {
                    if (prev >= 240) { // 240s Limit
                        stopRecording();
                        toast.warning("Maximum recording limit reached (4 mins)");
                        return prev;
                    }
                    return prev + 1;
                });
            }, 1000);

        } catch (err) {
            console.error("Error accessing microphone:", err);
            toast.error("Could not access microphone");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (timerRef.current) clearInterval(timerRef.current);
        }
    };

    const cancelRecording = () => {
        stopRecording();
        setAudioBlob(null);
        onCancel?.();
    };

    const sendRecording = async () => {
        if (!audioBlob) return;

        setIsUploading(true);
        // Convert Blob to File
        const file = new File([audioBlob], `voice-note-${Date.now()}.webm`, { type: "audio/webm" });

        await startUpload([file]);
    };

    const formatTime = (seconds: number) => {
        const min = Math.floor(seconds / 60);
        const sec = seconds % 60;
        return `${min}:${sec < 10 ? "0" : ""}${sec}`;
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
                mediaRecorderRef.current.stop();
            }
        };
    }, []);

    // Use Case 1: Idle (Show Mic Button)
    // But wait, the parent will likely switch between Input and Recorder based on state.
    // Actually, this component might govern the whole "Recording UI" state or just be the active state.
    // Let's assume this component is ONLY rendered when "Voice Mode" is active or it handles its own internal state
    // to expand/collapse.
    // Better: This component handles the "Active Recording" UI. The parent Button triggers it.

    // If we are recording or reviewing (have blob), show the UI.

    if (isUploading) {
        return (
            <div className={cn("flex items-center gap-2 px-3 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-md animate-pulse", className)}>
                <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Sending voice note...</span>
            </div>
        );
    }

    return (
        <div className={cn("flex items-center gap-2 w-full", className)}>
            {isRecording ? (
                <div className="flex items-center gap-3 flex-1 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-full border border-red-100 dark:border-red-900/30 transition-all">
                    <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-xs font-mono font-medium text-red-600 dark:text-red-400 min-w-[40px]">
                        {formatTime(duration)}
                    </span>
                    <div className="flex-1 h-8 flex items-center justify-center opacity-30">
                        {/* Fake Waveform */}
                        <div className="flex items-end gap-[2px] h-full">
                            {[...Array(10)].map((_, i) => (
                                <div key={i} className="w-1 bg-red-400 rounded-full animate-[pulse_1s_ease-in-out_infinite]" style={{ height: `${Math.random() * 100}%`, animationDelay: `${i * 0.1}s` }} />
                            ))}
                        </div>
                    </div>
                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 rounded-full hover:bg-red-100 text-red-600 dark:hover:bg-red-900/40"
                        onClick={stopRecording}
                    >
                        <Square className="w-4 h-4 fill-current" />
                    </Button>
                </div>
            ) : audioBlob ? (
                <div className="flex items-center gap-2 flex-1 bg-zinc-100 dark:bg-zinc-800 px-3 py-2 rounded-full border border-zinc-200 dark:border-zinc-700">
                    <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full" onClick={() => {
                        // Simple playback preview
                        const audio = new Audio(URL.createObjectURL(audioBlob));
                        audio.play();
                    }}>
                        <Play className="w-4 h-4" />
                    </Button>
                    <span className="text-xs font-mono text-muted-foreground flex-1 text-center">
                        Voice Note Ready
                    </span>
                    <Button size="icon" variant="ghost" onClick={cancelRecording} className="h-8 w-8 text-zinc-500 hover:text-red-500">
                        <X className="w-4 h-4" />
                    </Button>
                    <Button size="icon" onClick={sendRecording} className="h-8 w-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white">
                        <Send className="w-4 h-4" />
                    </Button>
                </div>
            ) : (
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={startRecording}
                    className="rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-muted-foreground transition-colors"
                    title="Record Voice Note"
                >
                    <Mic className="w-5 h-5" />
                </Button>
            )}
        </div>
    );
}
