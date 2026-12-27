package local.controlslife.mobile;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Um arquivo JSON por módulo, com os mesmos nomes do programa de Windows (desktop/saves.cjs). */
class Saves {

    private static final Pattern CHAVE = Pattern.compile("^controls-life:([a-z]+)(?::(corrompido)(?::(\\d+))?)?$");
    private static final Pattern ARQUIVO = Pattern.compile("^([a-z]+)(?:\\.(corrompido)(?:\\.(\\d+))?)?\\.json$");

    private final File pasta;

    Saves(File pasta) {
        this.pasta = pasta;
    }

    private static String juntar(Matcher partes, String separador) {
        StringBuilder texto = new StringBuilder(partes.group(1));
        for (int i = 2; i <= 3; i++) {
            if (partes.group(i) != null) texto.append(separador).append(partes.group(i));
        }
        return texto.toString();
    }

    private File arquivoDaChave(String chave) throws IOException {
        Matcher partes = CHAVE.matcher(chave);
        if (!partes.matches()) throw new IOException("Nome de save inválido.");
        return new File(pasta, juntar(partes, ".") + ".json");
    }

    synchronized List<String> chaves() throws IOException {
        List<String> chaves = new ArrayList<>();
        if (!pasta.exists()) return chaves;
        String[] nomes = pasta.list();
        if (nomes == null) throw new IOException("Não foi possível ler a pasta dos dados.");
        for (String nome : nomes) {
            Matcher partes = ARQUIVO.matcher(nome);
            if (partes.matches()) chaves.add("controls-life:" + juntar(partes, ":"));
        }
        return chaves;
    }

    /** null só quando o arquivo não existe. Outra falha lança, para nunca parecer que está vazio. */
    synchronized String ler(String chave) throws IOException {
        File arquivo = arquivoDaChave(chave);
        if (!arquivo.exists()) return null;
        return new String(Files.readAllBytes(arquivo.toPath()), StandardCharsets.UTF_8);
    }

    /** Grava em um arquivo temporário e troca: ficar sem bateria não deixa o save pela metade. */
    synchronized void gravar(String chave, String texto) throws IOException {
        File arquivo = arquivoDaChave(chave);
        Files.createDirectories(pasta.toPath());
        File temporario = new File(pasta, arquivo.getName() + ".tmp");
        try {
            try (FileOutputStream saida = new FileOutputStream(temporario)) {
                saida.write(texto.getBytes(StandardCharsets.UTF_8));
                saida.getFD().sync();
            }
            Files.move(
                temporario.toPath(),
                arquivo.toPath(),
                StandardCopyOption.ATOMIC_MOVE,
                StandardCopyOption.REPLACE_EXISTING
            );
        } finally {
            Files.deleteIfExists(temporario.toPath());
        }
    }

    synchronized void remover(String chave) throws IOException {
        Files.deleteIfExists(arquivoDaChave(chave).toPath());
    }
}
