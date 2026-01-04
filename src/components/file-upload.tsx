"use client";

import { UploadDropzone } from "@/utils/uploadthing";
import { X, FileIcon, Loader2 } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface FileUploadProps {
    endpoint: "projectAssets" | "editorToClient";
    value: string;
    onChange: (url?: string) => void;
}

export const FileUpload = ({ endpoint, value, onChange }: FileUploadProps) => {
    const fileType = value?.split(".").pop();

    if (value) {
        return (
            <div className="relative flex items-center p-4 mt-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-sm transition-all group">
                <div className="bg-zinc-200 dark:bg-zinc-800 p-2 rounded-md">
                    {['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(fileType || '') ? (
                        <div className="relative h-10 w-10 rounded overflow-hidden">
                            <Image
                                fill
                                src={value}
                                alt="Upload"
                                className="object-cover"
                            />
                        </div>
                    ) : (
                        <FileIcon className="h-6 w-6 text-zinc-500" />
                    )}
                </div>

                <div className="ml-3 flex-1 overflow-hidden">
                    <p className="text-sm font-medium text-foreground truncate">{value}</p>
                    <a href={value} target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:underline truncate block">
                        Open in new tab
                    </a>
                </div>

                <Button
                    onClick={() => onChange("")}
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-rose-500 hover:bg-rose-600 text-white p-0 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    type="button"
                >
                    <X className="h-3 w-3" />
                </Button>
            </div>
        )
    }

    return (
        <div className="w-full bg-zinc-50 dark:bg-zinc-900/50 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 overflow-hidden hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors">
            <UploadDropzone
                endpoint={endpoint}
                onClientUploadComplete={(res) => {
                    onChange(res?.[0].url);
                    toast.success("File uploaded successfully");
                }}
                onUploadError={(error: Error) => {
                    console.log(error);
                    toast.error(`Upload error: ${error.message}`);
                }}
                appearance={{
                    button: "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 text-sm font-medium px-4 py-2 rounded-md transition-colors",
                    container: "border-none py-8",
                    label: "text-zinc-500 hover:text-zinc-600 dark:text-zinc-400 dark:hover:text-zinc-300 font-normal",
                    allowedContent: "text-zinc-400 text-xs"
                }}
            />
        </div>
    );
};
