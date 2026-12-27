package local.controlslife.mobile;

import static org.junit.Assert.*;

import java.io.File;
import java.io.IOException;
import java.util.Collections;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class SavesTest {

    @Rule
    public TemporaryFolder temporaria = new TemporaryFolder();

    private File pasta;
    private Saves saves;

    @Before
    public void preparar() {
        pasta = new File(temporaria.getRoot(), "data");
        saves = new Saves(pasta);
    }

    @Test
    public void semDadosFicaVazio() throws IOException {
        assertTrue(saves.chaves().isEmpty());
        assertNull(saves.ler("controls-life:ponto"));
    }

    @Test
    public void gravaTrocaERemove() throws IOException {
        saves.gravar("controls-life:financas", "antigo");
        saves.gravar("controls-life:financas", "{\"nome\":\"Pão ✓\"}");
        assertEquals("{\"nome\":\"Pão ✓\"}", saves.ler("controls-life:financas"));
        assertArrayEquals(new String[] { "financas.json" }, pasta.list());
        saves.remover("controls-life:financas");
        saves.remover("controls-life:financas");
        assertTrue(saves.chaves().isEmpty());
    }

    @Test
    public void copiasUsamONomeDoWindows() throws IOException {
        saves.gravar("controls-life:rotina:corrompido:2", "x");
        assertArrayEquals(new String[] { "rotina.corrompido.2.json" }, pasta.list());
        assertEquals(Collections.singletonList("controls-life:rotina:corrompido:2"), saves.chaves());
    }

    @Test
    public void recusaNomeForaDoPadrao() {
        assertThrows(IOException.class, () -> saves.gravar("controls-life:../fora", "x"));
        assertThrows(IOException.class, () -> saves.ler("outro:ponto"));
    }
}
