export const isScreenCaptureSupported = (mediaDevices = globalThis.navigator?.mediaDevices) =>
    typeof mediaDevices?.getDisplayMedia === 'function';

const waitForFrameMetadata = (video) =>
    new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error('Could not read the selected screen.'));
    });

const renderVideoFrame = async (video, documentRef) => {
    if (!video.videoWidth || !video.videoHeight) throw new Error('The selected screen has no image data.');

    const canvas = documentRef.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Screen capture is not available.');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error('Could not create a screenshot image.'))),
            'image/png',
        );
    });
};

const createScreenshotFile = (image, FileConstructor, now) => {
    if (typeof FileConstructor !== 'function') throw new Error('File attachments are not available here.');
    const timestamp = new Date(now()).toISOString().replace(/[:.]/g, '-');
    return new FileConstructor([image], `screenshot-${timestamp}.png`, { type: 'image/png' });
};

export const captureScreenshot = async ({
    mediaDevices = globalThis.navigator?.mediaDevices,
    documentRef = globalThis.document,
    FileConstructor = globalThis.File,
    now = Date.now,
} = {}) => {
    if (!isScreenCaptureSupported(mediaDevices) || typeof documentRef?.createElement !== 'function') {
        throw new Error('Screen capture is not available in this environment.');
    }

    const stream = await mediaDevices.getDisplayMedia({ video: true, audio: false });
    try {
        const video = documentRef.createElement('video');
        video.muted = true;
        const frameLoaded = waitForFrameMetadata(video);
        video.srcObject = stream;
        await frameLoaded;
        await video.play();
        const image = await renderVideoFrame(video, documentRef);
        return createScreenshotFile(image, FileConstructor, now);
    } finally {
        stream.getTracks().forEach((track) => track.stop());
    }
};
