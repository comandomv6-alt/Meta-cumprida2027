
const fs = require('fs');

function read(path) {
    if (!fs.existsSync(path)) {
        throw new Error('Arquivo não encontrado: ' + path);
    }
    return fs.readFileSync(path, 'utf8');
}

function write(path, content) {
    fs.writeFileSync(path, content, 'utf8');
}

function replaceRequired(content, pattern, replacement, label) {
    if (!pattern.test(content)) {
        throw new Error('Não foi possível atualizar: ' + label);
    }
    return content.replace(pattern, replacement);
}

// 1. Atualiza as versões mínimas e de compilação do Android
let variables = read('android/variables.gradle');

variables = replaceRequired(
    variables,
    /compileSdkVersion\s*=\s*\d+/,
    'compileSdkVersion = 36',
    'compileSdkVersion'
);

variables = replaceRequired(
    variables,
    /minSdkVersion\s*=\s*\d+/,
    'minSdkVersion = 23',
    'minSdkVersion'
);

write('android/variables.gradle', variables);

// 2. Atualiza o Android Gradle Plugin
let rootGradle = read('android/build.gradle');

rootGradle = replaceRequired(
    rootGradle,
    /com\.android\.tools\.build:gradle:[\d.]+/,
    'com.android.tools.build:gradle:8.9.1',
    'Android Gradle Plugin'
);

write('android/build.gradle', rootGradle);

// 3. Atualiza o Gradle Wrapper
const wrapperPath = 'android/gradle/wrapper/gradle-wrapper.properties';
let wrapper = read(wrapperPath);

wrapper = replaceRequired(
    wrapper,
    /gradle-[\d.]+-(all|bin)\.zip/,
    'gradle-8.11.1-all.zip',
    'Gradle Wrapper'
);

write(wrapperPath, wrapper);

// 4. Adiciona o SDK Start.io
const gradlePath = 'android/app/build.gradle';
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

// 5. Configura permissões e App ID
const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = read(manifestPath);

const permissions = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.AD_ID'
];

for (const permission of permissions) {
    if (!manifest.includes('android:name="' + permission + '"')) {
        const end = manifest.indexOf('>', manifest.indexOf('<manifest'));

        if (end < 0) {
            throw new Error('Tag manifest inválida');
        }

        manifest =
            manifest.slice(0, end + 1) +
            '\n    <uses-permission android:name="' + permission + '" />' +
            manifest.slice(end + 1);
    }
}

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

console.log('Start.io configurada. Android mínimo: API 23.');
