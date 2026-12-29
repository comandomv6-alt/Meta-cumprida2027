
const fs = require('fs');
const path = require('path');

function read(file) {
    if (!fs.existsSync(file)) {
        throw new Error('Arquivo não encontrado: ' + file);
    }
    return fs.readFileSync(file, 'utf8');
}

function write(file, content) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, 'utf8');
}

function replaceRequired(content, pattern, replacement, label) {
    if (!pattern.test(content)) {
        throw new Error('Não foi possível atualizar: ' + label);
    }
    return content.replace(pattern, replacement);
}

const appId = '211606789';
const packageName = 'com.metacumprida.app';

// 1. Configura versões do Android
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

// 2. Configura Android Gradle Plugin
let rootGradle = read('android/build.gradle');

rootGradle = replaceRequired(
    rootGradle,
    /com\.android\.tools\.build:gradle:[\d.]+/,
    'com.android.tools.build:gradle:8.9.1',
    'Android Gradle Plugin'
);

write('android/build.gradle', rootGradle);

// 3. Configura Gradle Wrapper
const wrapperPath = 'android/gradle/wrapper/gradle-wrapper.properties';
let wrapper = read(wrapperPath);

wrapper = replaceRequired(
    wrapper,
    /gradle-[\d.]+-(all|bin)\.zip/,
    'gradle-8.11.1-all.zip',
    'Gradle Wrapper'
);

write(wrapperPath, wrapper);

// 4. Adiciona dependência Start.io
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

// 5. Configura permissões e identificação do SDK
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

const metadata = '<meta-data android:name="com.startapp.sdk.APPLICATION_ID" android:value="' + appId + '" />';

if (manifest.includes('com.startapp.sdk.APPLICATION_ID')) {
    manifest = manifest.replace(
        /<meta-data\b(?=[^>]*com\.startapp\.sdk\.APPLICATION_ID)[^>]*\/>/,
        metadata
    );
} else {
    const application = manifest.match(/<application\b[^>]*>/);

    if (!application) {
        throw new Error('Tag application não encontrada');
    }

    manifest = manifest.replace(
        application[0],
        application[0] + '\n        ' + metadata
    );
}

write(manifestPath, manifest);

// 6. Cria a atividade Android com a integração Start.io
const javaPath = 'android/app/src/main/java/' +
    packageName.replace(/\./g, '/') +
    '/MainActivity.java';

const javaCode = `package ${packageName};

import android.os.Bundle;
import android.util.Log;
import android.webkit.JavascriptInterface;

import com.getcapacitor.BridgeActivity;
import com.startapp.sdk.adsbase.Ad;
import com.startapp.sdk.adsbase.StartAppAd;
import com.startapp.sdk.adsbase.StartAppSDK;
import com.startapp.sdk.adsbase.adlisteners.AdDisplayListener;
import com.startapp.sdk.adsbase.adlisteners.AdEventListener;

public class MainActivity extends BridgeActivity {

    private static final String TAG = "StartIoIntegration";

    private StartAppAd interstitial;
    private boolean adReady = false;
    private boolean adLoading = false;
    private boolean showWhenReady = false;
    private boolean adShowing = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        StartAppSDK.init(this, "211606789");
        StartAppSDK.setTestAdsEnabled(true);
        super.onCreate(savedInstanceState);

        getBridge().getWebView().addJavascriptInterface(
            new StartIoBridge(),
            "StartIoNative"
        );

        getBridge().getWebView().reload();

        interstitial = new StartAppAd(this);
        loadInterstitial();
    }

    private void aviso(String texto) {
        android.widget.Toast.makeText(this, "Anúncio: " + texto, android.widget.Toast.LENGTH_LONG).show();
    }

    private void loadInterstitial() {
        if (adLoading || adReady || isFinishing()) {
            return;
        }

        adLoading = true;

        interstitial.loadAd(new AdEventListener() {
            @Override
            public void onReceiveAd(Ad ad) {
                runOnUiThread(() -> {
                    adLoading = false;
                    adReady = true;
                    Log.d(TAG, "Anúncio carregado.");
                    aviso("carregado");

                    if (showWhenReady) {
                        showLoadedInterstitial();
                    }
                });
            }

            @Override
            public void onFailedToReceiveAd(Ad ad) {
                runOnUiThread(() -> {
                    adLoading = false;
                    adReady = false;
                    Log.w(TAG, "Não foi possível carregar o anúncio.");
                    aviso("falhou: " + (ad == null ? "sem detalhe" : ad.getErrorMessage()));
                });
            }
        });
    }

    private void requestInterstitial() {
        if (isFinishing() || adShowing) {
            return;
        }

        showWhenReady = true;

        if (adReady) {
            showLoadedInterstitial();
        } else if (!adLoading) {
            loadInterstitial();
        }
    }

    private void showLoadedInterstitial() {
        if (!adReady || adShowing || isFinishing()) {
            return;
        }

        adReady = false;
        showWhenReady = false;
        adShowing = true;

        try {
            interstitial.showAd(new AdDisplayListener() {
                @Override
                public void adDisplayed(Ad ad) {
                    Log.d(TAG, "Anúncio exibido.");
                }

                @Override
                public void adHidden(Ad ad) {
                    runOnUiThread(() -> {
                        adShowing = false;
                        interstitial = new StartAppAd(MainActivity.this);
                        loadInterstitial();
                    });
                }

                @Override
                public void adClicked(Ad ad) {
                    Log.d(TAG, "Anúncio clicado.");
                }

                @Override
                public void adNotDisplayed(Ad ad) {
                    runOnUiThread(() -> {
                        adShowing = false;
                        interstitial = new StartAppAd(MainActivity.this);
                        loadInterstitial();
                    });
                }
            });
        } catch (Exception e) {
            Log.e(TAG, "Erro ao exibir anúncio.", e);
            adShowing = false;
            interstitial = new StartAppAd(this);
            loadInterstitial();
        }
    }

    private class StartIoBridge {
        @JavascriptInterface
        public void showInterstitial() {
            runOnUiThread(() -> requestInterstitial());
        }
    }
}
`;

write(javaPath, javaCode);

console.log('Start.io configurada com integração nativa.');
console.log('App ID: ' + appId);
console.log('Atividade criada: ' + javaPath);
