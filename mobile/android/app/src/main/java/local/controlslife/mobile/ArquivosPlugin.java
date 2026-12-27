package local.controlslife.mobile;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Dados e arquivos do app. O lado da interface está em compartilhado/infraestrutura/android.ts. */
@CapacitorPlugin(name = "Arquivos")
public class ArquivosPlugin extends Plugin {

    /** Os plugins carregam antes da página, então os saves já existem quando a interface abre. */
    @Override
    public void load() {
        Saves saves = new Saves(new File(getContext().getFilesDir(), "data"));
        getBridge().getWebView().addJavascriptInterface(new Ponte(saves), "controlsLifeSaves");
    }

    private interface Acao {
        Object executar() throws IOException;
    }

    /** Síncrona de propósito: a tela só mostra como salvo o que já está no aparelho. */
    public static class Ponte {

        private final Saves saves;

        Ponte(Saves saves) {
            this.saves = saves;
        }

        /** Devolve {"valor": ...} ou {"erro": "..."}. */
        private static String responder(Acao acao) {
            JSONObject resposta = new JSONObject();
            try {
                try {
                    Object valor = acao.executar();
                    resposta.put("valor", valor == null ? JSONObject.NULL : valor);
                } catch (IOException | RuntimeException erro) {
                    resposta.put("erro", String.valueOf(erro.getMessage()));
                }
            } catch (JSONException erro) {
                return "{\"erro\":\"Falha ao responder.\"}";
            }
            return resposta.toString();
        }

        @JavascriptInterface
        public String chaves() {
            return responder(() -> new JSONArray(saves.chaves()));
        }

        @JavascriptInterface
        public String ler(String chave) {
            return responder(() -> saves.ler(chave));
        }

        @JavascriptInterface
        public String gravar(String chave, String texto) {
            return responder(() -> {
                saves.gravar(chave, texto);
                return null;
            });
        }

        @JavascriptInterface
        public String remover(String chave) {
            return responder(() -> {
                saves.remover(chave);
                return null;
            });
        }
    }

    /** Abre a tela do sistema para escolher onde guardar. Responde { salvo: false } se a pessoa desistir. */
    @PluginMethod
    public void salvar(PluginCall call) {
        String nome = call.getString("nome");
        if (nome == null || call.getString("conteudo") == null) {
            call.reject("Arquivo inválido.");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("tipo", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, nome);
        try {
            startActivityForResult(call, intent, "aoEscolher");
        } catch (ActivityNotFoundException erro) {
            call.reject("Este aparelho não tem onde salvar arquivos.");
        }
    }

    @ActivityCallback
    private void aoEscolher(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        Intent dados = resultado.getData();
        Uri destino = dados == null ? null : dados.getData();
        if (resultado.getResultCode() != Activity.RESULT_OK || destino == null) {
            call.resolve(new JSObject().put("salvo", false));
            return;
        }
        // Fora da tela principal: o destino pode ser um serviço de nuvem.
        execute(() -> {
            try (OutputStream saida = getContext().getContentResolver().openOutputStream(destino, "wt")) {
                if (saida == null) throw new IOException("Destino indisponível.");
                saida.write(call.getString("conteudo", "").getBytes(StandardCharsets.UTF_8));
            } catch (IOException | RuntimeException erro) {
                call.reject("Não foi possível gravar o arquivo.");
                return;
            }
            call.resolve(new JSObject().put("salvo", true));
        });
    }
}
