package local.controlslife.mobile;

import static org.junit.Assert.*;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class BaixadorTest {

    /** SHA-256 de "abc". */
    private static final String SHA = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";

    @Rule
    public TemporaryFolder temporaria = new TemporaryFolder();

    private File destino;
    private Baixador baixador;

    @Before
    public void preparar() {
        destino = new File(temporaria.getRoot(), "atualizacao/app.apk");
        baixador = new Baixador(destino, 3, SHA);
    }

    private void gravar(String texto, boolean cancelado) throws IOException {
        baixador.gravar(new ByteArrayInputStream(texto.getBytes(StandardCharsets.UTF_8)), () -> cancelado, (total) -> {});
    }

    @Test
    public void guardaOQueConfere() throws IOException {
        assertFalse(baixador.jaBaixado());
        gravar("abc", false);
        assertTrue(baixador.jaBaixado());
        assertArrayEquals(new String[] { "app.apk" }, destino.getParentFile().list());
    }

    @Test
    public void descartaAlteradoIncompletoMaiorOuCancelado() {
        for (String ruim : new String[] { "abd", "ab", "abcd", "" }) assertThrows(IOException.class, () -> gravar(ruim, false));
        assertThrows(IOException.class, () -> gravar("abc", true));
        assertEquals(0, destino.getParentFile().list().length);
    }

    @Test
    public void naoReaproveitaArquivoTrocado() throws IOException {
        gravar("abc", false);
        Files.write(destino.toPath(), "xyz".getBytes(StandardCharsets.UTF_8));
        assertFalse(baixador.jaBaixado());
    }
}
