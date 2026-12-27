
const fs = require('fs');

const gradlePath = 'android/app/build.gradle';
const manifestPath = 'android/app/src/main/AndroidManifest.xml';

function read(path) {
    if (!fs.existsSync(path)) {
        throw new Error('Arquivo não encontrado: ' + path);
    }
    return fs.readFileSync(path, 'utf8');
}

function write(path, content) {
    fs.writeFileSync(path, content, 'utf8');
}

// 1. Adiciona o SDK ao Gradle
let gradle = read(gradlePath);

if (!gradle.includes('com.startapp:inapp-sdk')) {
    const start = gradle.indexOf('dependencies');
    const open = gradle.indexOf('{', start);

    if (start < 0 || open < 0) {
        throw new Error('Bloco dependencies não encontrado');
    }

    let depth = 0;
    let close = -1;

    for (let i = open; i < gradle.length; i++) {
        if (gradle[i] === '{') depth++;
        if (gradle[i] === '}') {
            depth--;
            if (depth === 0) {
                close = i;
                break;
            }
        }
    }

    if (close < 0) {
        throw new Error('Bloco Gradle inválido');
    }

    gradle =
        gradle.slice(0, close) +
        "    implementation 'com.startapp:inapp-sdk:6.0.0'\n" +
        gradle.slice(close);
}

write(gradlePath, gradle);

// 2. Configura o AndroidManifest
let manifest = read(manifestPath);

const permissions = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.AD_ID'
];

for (const permission of permissions) {
    if (!manifest.includes('android:name="' + permission + '"')) {
        manifest = manifest.replace(
            '<manifest',
            '<manifest'
        );

        const end = manifest.indexOf('>', manifest.indexOf('<manifest'));

        manifest =
            manifest.slice(0, end + 1) +
            '\n    <uses-permission android:name="' + permission + '" />' +
            manifest.slice(end + 1);
    }
}

// 3. Insere o ID da Start.io
const appId = '211606789';

if (!manifest.includes('com.startapp.sdk.APPLICATION_ID')) {
    const application = manifest.match(/<application\b[^>]*>/);

    if (!application) {
        throw new Error('Tag application não encontrada');
    }

    manifest = manifest.replace(
        application[0],
        application[0] +
        '\n        <meta-data android:name="com.startapp.sdk.APPLICATION_ID" android:value="' + appId + '" />'
    );
}

write(manifestPath, manifest);

console.log('Start.io SDK e App ID configurados.');

