import { createUploadthing, type FileRouter } from "uploadthing/next";

const f = createUploadthing();

const auth = (req: Request) => ({ id: "mock_user_id" }); // Fake auth for now

// FileRouter for your app, can contain multiple FileRoutes
export const ourFileRouter = {
    // Define as many FileRoutes as you like, each with a unique routeSlug
    projectAssets: f({
        image: { maxFileSize: "4MB", maxFileCount: 4 },
        video: { maxFileSize: "512MB", maxFileCount: 1 },
        text: { maxFileSize: "4MB" },
        pdf: { maxFileSize: "16MB" }
    })
        // Set permissions and file types for this FileRoute
        .middleware(async ({ req }) => {
            // This code runs on your server before upload
            const user = await auth(req);

            // If you throw, the user will not be able to upload
            if (!user) throw new Error("Unauthorized");

            // Whatever is returned here is accessible in onUploadComplete as `metadata`
            return { userId: user.id };
        })
        .onUploadComplete(async ({ metadata, file }) => {
            // This code RUNS ON YOUR SERVER after upload
            console.log("Upload complete for userId:", metadata.userId);
            console.log("file url", file.url);
            return { uploadedBy: metadata.userId };
        }),

    editorToClient: f({ video: { maxFileSize: "512MB", maxFileCount: 1 } })
        .middleware(async ({ req }) => {
            const user = await auth(req);
            if (!user) throw new Error("Unauthorized");
            return { userId: user.id };
        })
        .onUploadComplete(async ({ metadata, file }) => {
            console.log("Editor delivery complete:", file.url);
            return { uploadedBy: metadata.userId };
        }),

    chatAttachment: f({
        audio: { maxFileSize: "16MB", maxFileCount: 1 },
        image: { maxFileSize: "4MB", maxFileCount: 1 }
    })
        .middleware(async ({ req }) => {
            const user = await auth(req);
            if (!user) throw new Error("Unauthorized");
            return { userId: user.id };
        })
        .onUploadComplete(async ({ metadata, file }) => {
            console.log("Chat attachment uploaded:", file.url);
            return { uploadedBy: metadata.userId };
        }),

} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
