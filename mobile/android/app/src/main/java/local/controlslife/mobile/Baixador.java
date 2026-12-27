package local.controlslife.mobile;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.function.BooleanSupplier;
import java.util.function.LongConsumer;

/** Grava o APK e confere o tamanho e o SHA-256. O arquivo final só existe depois de conferido. */
class Baixador {

    private final File destino;
    private final long tamanho;
    private final String sha256;

    Baixador(File destino, long tamanho, String sha256) {
        this.destino = destino;
        this.tamanho = tamanho;
        this.sha256 = sha256;
    }

    private static MessageDigest novoResumo() throws IOException {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException erro) {
            throw new IOException(erro);
        }
    }

    private boolean confere(MessageDigest resumo) {
        StringBuilder texto = new StringBuilder();
        for (byte b : resumo.digest()) texto.append(String.format("%02x", b));
        return texto.toString().equals(sha256);
    }

    /** O arquivo de antes ainda serve, por exemplo depois de a pessoa dar a permissão de instalar. */
    boolean jaBaixado() throws IOException {
        if (destino.length() != tamanho) return false;
        MessageDigest resumo = novoResumo();
        try (InputStream entrada = new FileInputStream(destino)) {
            byte[] parte = new byte[65536];
            for (int lidos; (lidos = entrada.read(parte)) > 0; ) resumo.update(parte, 0, lidos);
        }
        return confere(resumo);
    }

    void gravar(InputStream entrada, BooleanSupplier cancelado, LongConsumer aoAvancar) throws IOException {
        Files.createDirectories(destino.getParentFile().toPath());
        File parcial = new File(destino.getParentFile(), destino.getName() + ".part");
        try {
            MessageDigest resumo = novoResumo();
            long total = 0;
            try (FileOutputStream saida = new FileOutputStream(parcial)) {
                byte[] parte = new byte[65536];
                for (int lidos; (lidos = entrada.read(parte)) > 0; ) {
                    if (cancelado.getAsBoolean()) throw new IOException("Cancelado.");
                    total += lidos;
                    if (total > tamanho) break;
                    saida.write(parte, 0, lidos);
                    resumo.update(parte, 0, lidos);
                    aoAvancar.accept(total);
                }
            }
            if (cancelado.getAsBoolean()) throw new IOException("Cancelado.");
            if (total != tamanho || !confere(resumo)) throw new IOException("O download não passou na conferência.");
            Files.move(parcial.toPath(), destino.toPath(), StandardCopyOption.REPLACE_EXISTING);
        } finally {
            Files.deleteIfExists(parcial.toPath());
        }
    }
}
