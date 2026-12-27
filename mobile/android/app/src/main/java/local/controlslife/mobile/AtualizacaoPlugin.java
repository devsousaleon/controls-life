package local.controlslife.mobile;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Baixa o APK de uma Release e abre a tela de instalação do Android. A busca da versão fica na interface,
 * em compartilhado/infraestrutura/atualizacaoAndroid.ts.
 */
@CapacitorPlugin(name = "Atualizacao")
public class AtualizacaoPlugin extends Plugin {

    private static final String ORIGEM = "https://github.com/devsousaleon/controls-life/releases/download/";

    private final AtomicBoolean ocupado = new AtomicBoolean();
    private volatile boolean cancelado;

    /** A pasta de cache já é compartilhada pelo FileProvider (res/xml/file_paths.xml). */
    private File apk() {
        return new File(getContext().getCacheDir(), "atualizacao/ControlsLife.apk");
    }

    @PluginMethod
    public void baixar(PluginCall call) {
        String url = call.getString("url", "");
        String sha256 = call.getString("sha256", "");
        long tamanho = call.getData().optLong("tamanho");
        if (!url.startsWith(ORIGEM) || !sha256.matches("[a-f0-9]{64}") || tamanho <= 0) {
            call.reject("Atualização inválida.");
            return;
        }
        if (!ocupado.compareAndSet(false, true)) {
            call.reject("Já existe um download em andamento.");
            return;
        }
        cancelado = false;
        // Em uma linha própria: a dos plugins é uma só, e o cancelamento precisa passar por ela.
        new Thread(() -> {
            try {
                Baixador baixador = new Baixador(apk(), tamanho, sha256);
                if (!baixador.jaBaixado()) baixarDe(url, baixador);
                call.resolve();
            } catch (IOException | RuntimeException erro) {
                call.reject("Não foi possível baixar a atualização. Confira a internet e o espaço livre e tente de novo.");
            } finally {
                ocupado.set(false);
            }
        }, "atualizacao").start();
    }

    private void baixarDe(String url, Baixador baixador) throws IOException {
        HttpURLConnection conexao = (HttpURLConnection) new URL(url).openConnection();
        conexao.setConnectTimeout(15_000);
        conexao.setReadTimeout(30_000);
        conexao.setUseCaches(false);
        try {
            if (conexao.getResponseCode() != HttpURLConnection.HTTP_OK) throw new IOException("Arquivo indisponível.");
            long[] avisado = { 0 };
            try (InputStream entrada = conexao.getInputStream()) {
                baixador.gravar(entrada, () -> cancelado, (baixado) -> {
                    long agora = System.currentTimeMillis();
                    if (agora - avisado[0] < 200) return;
                    avisado[0] = agora;
                    notifyListeners("progresso", new JSObject().put("baixado", baixado));
                });
            }
        } finally {
            conexao.disconnect();
        }
    }

    @PluginMethod
    public void cancelar(PluginCall call) {
        cancelado = true;
        call.resolve();
    }

    /** Responde { aberto: false } se a pessoa não permitir que o app instale atualizações. */
    @PluginMethod
    public void instalar(PluginCall call) {
        if (getContext().getPackageManager().canRequestPackageInstalls()) {
            abrirInstalador(call);
            return;
        }
        Intent intent = new Intent(
            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:" + getContext().getPackageName())
        );
        try {
            startActivityForResult(call, intent, "aoPermitir");
        } catch (ActivityNotFoundException erro) {
            call.reject("Este aparelho não permite instalar atualizações por aqui.");
        }
    }

    @ActivityCallback
    private void aoPermitir(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        if (getContext().getPackageManager().canRequestPackageInstalls()) abrirInstalador(call);
        else call.resolve(new JSObject().put("aberto", false));
    }

    private void abrirInstalador(PluginCall call) {
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk());
            getActivity().startActivity(
                new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(uri, "application/vnd.android.package-archive")
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            );
        } catch (RuntimeException erro) {
            call.reject("Não foi possível abrir a instalação.");
            return;
        }
        call.resolve(new JSObject().put("aberto", true));
    }

    /** Apaga o APK de uma atualização que já foi instalada. */
    @PluginMethod
    public void limpar(PluginCall call) {
        if (!ocupado.get()) apk().delete();
        call.resolve();
    }
}
