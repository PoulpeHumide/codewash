import { describe, expect, it, vi } from 'vitest';
import { captureScreenshot, isScreenCaptureSupported } from './screenCapture';

const createScreenCaptureDependencies = ({
    hasContext = true,
    hasBlob = true,
    loadMetadata = true,
    width = 800,
    height = 600,
} = {}) => {
    const track = { stop: vi.fn() };
    const stream = { getTracks: () => [track] };
    const context = { drawImage: vi.fn() };
    const video = {
        videoWidth: width,
        videoHeight: height,
        play: vi.fn().mockResolvedValue(undefined),
        muted: false,
        onloadedmetadata: null,
        onerror: null,
        set srcObject(value) {
            this.stream = value;
            queueMicrotask(() => (loadMetadata ? this.onloadedmetadata?.() : this.onerror?.()));
        },
    };
    const canvas = {
        width: 0,
        height: 0,
        getContext: vi.fn(() => (hasContext ? context : null)),
        toBlob: vi.fn((callback) => callback(hasBlob ? new Blob(['pixels'], { type: 'image/png' }) : null)),
    };
    const documentRef = {
        createElement: vi.fn((tag) => (tag === 'video' ? video : canvas)),
    };
    const mediaDevices = { getDisplayMedia: vi.fn().mockResolvedValue(stream) };
    class MockFile {
        constructor(parts, name, { type }) {
            this.parts = parts;
            this.name = name;
            this.type = type;
            this.size = parts[0].size;
        }
    }

    return { track, context, video, canvas, documentRef, mediaDevices, FileConstructor: MockFile };
};

describe('screen capture', () => {
    it('detects when browser display capture is available', () => {
        expect(isScreenCaptureSupported({ getDisplayMedia: vi.fn() })).toBe(true);
        expect(isScreenCaptureSupported({})).toBe(false);
        expect(isScreenCaptureSupported(null)).toBe(false);
    });

    it('captures the selected display as a PNG and always releases the media track', async () => {
        const dependencies = createScreenCaptureDependencies();

        const screenshot = await captureScreenshot({ ...dependencies, now: () => 0 });

        expect(dependencies.mediaDevices.getDisplayMedia).toHaveBeenCalledWith({ video: true, audio: false });
        expect(dependencies.video.play).toHaveBeenCalledOnce();
        expect(dependencies.canvas.width).toBe(800);
        expect(dependencies.canvas.height).toBe(600);
        expect(dependencies.context.drawImage).toHaveBeenCalledWith(dependencies.video, 0, 0, 800, 600);
        expect(dependencies.canvas.toBlob).toHaveBeenCalled();
        expect(screenshot).toMatchObject({
            name: 'screenshot-1970-01-01T00-00-00-000Z.png',
            type: 'image/png',
        });
        expect(dependencies.track.stop).toHaveBeenCalledOnce();
    });

    it('reports unsupported display capture before requesting a stream', async () => {
        await expect(captureScreenshot({ mediaDevices: {}, documentRef: {} })).rejects.toThrow(
            'Screen capture is not available in this environment.',
        );
    });

    it('releases the stream when the selected display cannot be rendered', async () => {
        const dependencies = createScreenCaptureDependencies({ hasContext: false });

        await expect(captureScreenshot(dependencies)).rejects.toThrow('Screen capture is not available.');
        expect(dependencies.track.stop).toHaveBeenCalledOnce();
    });

    it('reports a failed frame and releases the stream', async () => {
        const dependencies = createScreenCaptureDependencies({ hasBlob: false });

        await expect(captureScreenshot(dependencies)).rejects.toThrow('Could not create a screenshot image.');
        expect(dependencies.track.stop).toHaveBeenCalledOnce();
    });

    it('rejects empty screen frames and releases the stream', async () => {
        const dependencies = createScreenCaptureDependencies({ width: 0 });

        await expect(captureScreenshot(dependencies)).rejects.toThrow('The selected screen has no image data.');
        expect(dependencies.track.stop).toHaveBeenCalledOnce();
    });

    it('reports when the environment cannot create file attachments', async () => {
        const dependencies = createScreenCaptureDependencies();

        await expect(captureScreenshot({ ...dependencies, FileConstructor: null })).rejects.toThrow(
            'File attachments are not available here.',
        );
        expect(dependencies.track.stop).toHaveBeenCalledOnce();
    });

    it('reports a display that fails to load', async () => {
        const dependencies = createScreenCaptureDependencies({ loadMetadata: false });

        await expect(captureScreenshot(dependencies)).rejects.toThrow('Could not read the selected screen.');
        expect(dependencies.track.stop).toHaveBeenCalledOnce();
    });
});
