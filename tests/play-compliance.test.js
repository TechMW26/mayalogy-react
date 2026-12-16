import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Android uses system pickers without broad media or storage permissions', async () => {
    const [manifest, activity] = await Promise.all([
        read('android-app/app/src/main/AndroidManifest.xml'),
        read('android-app/app/src/main/java/com/maya/astrology/MainActivity.kt')
    ]);

    assert.doesNotMatch(manifest, /READ_MEDIA_(?:IMAGES|VIDEO)/);
    assert.doesNotMatch(manifest, /READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE/);
    assert.match(activity, /Intent\.ACTION_OPEN_DOCUMENT/);
    assert.match(activity, /Intent\.EXTRA_ALLOW_MULTIPLE/);
});

test('declared account deletion URL clearly identifies Mayalogy and the deletion process', async () => {
    const page = await read('public/privacy.html');

    assert.match(page, /Mayalogy/i);
    assert.match(page, /MW FutureTech/i);
    assert.match(page, /Delete your Mayalogy account/i);
    assert.match(page, /7 working days/i);
    assert.match(page, /support@mayalogy\.in/i);
    assert.match(page, /profile and authentication record/i);
});
