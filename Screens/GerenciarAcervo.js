
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { auth, db } from '../firebaseConfig';

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch
} from 'firebase/firestore';

export default function GerenciarAcervo() {
    const livrosAntigos = [
  {
    titulo: 'Orgulho e Preconceito',
    autor: 'Jane Austen',
    genero: 'Romance'
  },
  {
    titulo: 'Drácula',
    autor: 'Bram Stoker',
    genero: 'Terror'
  },
  {
    titulo: 'Dom Casmurro',
    autor: 'Machado de Assis',
    genero: 'Romance'
  },
  {
    titulo: 'O Senhor dos Anéis',
    autor: 'J.R.R. Tolkien',
    genero: 'Fantasia'
  },
  {
    titulo: 'Clean Code',
    autor: 'Robert C. Martin',
    genero: 'Tecnologia'
  },
  {
    titulo: 'Como Eu Era Antes de Você',
    autor: 'Jojo Moyes',
    genero: 'Romance'
  },
  {
    titulo: 'Harry Potter e a Pedra Filosofal',
    autor: 'J.K. Rowling',
    genero: 'Fantasia'
  },
  {
    titulo: 'A Culpa é das Estrelas',
    autor: 'John Green',
    genero: 'Romance'
  },
  {
    titulo: 'O Cortiço',
    autor: 'Aluísio Azevedo',
    genero: 'Clássico'
  },
  {
    titulo: 'O Iluminado',
    autor: 'Stephen King',
    genero: 'Terror'
  },
  {
    titulo: 'O Programador Pragmático',
    autor: 'Andrew Hunt e David Thomas',
    genero: 'Tecnologia'
  }
];

const [migrando, setMigrando] = useState(false);
  const [livros, setLivros] = useState([]);

  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [genero, setGenero] = useState('');
  const [isbn, setIsbn] = useState('');
  const [capaUrl, setCapaUrl] = useState('');
const [quantidadeTotal, setQuantidadeTotal] = useState('1');
  const [livroEditando, setLivroEditando] = useState(null);
  const [ehAdmin, setEhAdmin] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Verifica o perfil e carrega os livros
  useEffect(() => {
    let cancelarConsulta;

    async function verificarAdministrador() {
      try {
        const usuario = auth.currentUser;

        if (!usuario) {
          setEhAdmin(false);
          setCarregando(false);
          return;
        }

        const usuarioRef = doc(db, 'usuarios', usuario.uid);
        const resultado = await getDoc(usuarioRef);

        if (!resultado.exists()) {
          setEhAdmin(false);
          setCarregando(false);
          return;
        }

        const tipo = resultado.data().tipo;

        if (tipo !== 'adm' && tipo !== 'bibliotecario') {
          setEhAdmin(false);
          setCarregando(false);
          return;
        }

        setEhAdmin(true);

        // Atualiza a lista automaticamente
        cancelarConsulta = onSnapshot(
          collection(db, 'livros'),
          (snapshot) => {
            const lista = snapshot.docs.map((item) => ({
              id: item.id,
              ...item.data(),
            }));

            setLivros(lista);
            setCarregando(false);
          },
          (erro) => {
            console.log('Erro ao carregar livros:', erro);
            Alert.alert('Erro', 'Não foi possível carregar os livros.');
            setCarregando(false);
          }
        );

      } catch (erro) {
        console.log('Erro ao verificar administrador:', erro);
        setEhAdmin(false);
        setCarregando(false);
      }
    }

    verificarAdministrador();

    return () => {
      if (cancelarConsulta) {
        cancelarConsulta();
      }
    };
  }, []);

  const buscarCapa = async (titulo, autor) => {
  try {
    const url =
      `https://openlibrary.org/search.json?title=${encodeURIComponent(titulo)}` +
      `&author=${encodeURIComponent(autor)}&limit=1`;

    const resposta = await fetch(url);
    const dados = await resposta.json();

    const livroEncontrado = dados.docs?.[0];

    if (livroEncontrado?.cover_i) {
      return `https://covers.openlibrary.org/b/id/${livroEncontrado.cover_i}-M.jpg`;
    }

    return '';
  } catch (erro) {
    console.log('Erro ao buscar capa:', erro);
    return '';
  }
};



const migrarLivrosAntigos = () => {
  Alert.alert(
    'Migrar livros antigos',
    'Deseja cadastrar os 11 livros antigos no Firestore? Os livros que já existem não serão duplicados.',
    [
      {
        text: 'Cancelar',
        style: 'cancel'
      },
      {
        text: 'Migrar',
        onPress: async () => {
          try {
            setMigrando(true);

            // Busca os livros que já estão no Firestore
            const consulta = await getDocs(collection(db, 'livros'));

            // Guarda os títulos existentes
            const titulosExistentes = consulta.docs.map((documento) =>
              documento.data().titulo?.trim().toLowerCase()
            );

            // Prepara o lote de novos livros
            const lote = writeBatch(db);
            let quantidadeAdicionada = 0;

            for (const livro of livrosAntigos) {
              const tituloNormalizado = livro.titulo.trim().toLowerCase();

              // Não cadastra um livro que já existe
              if (titulosExistentes.includes(tituloNormalizado)) {
                continue;
              }

              // Procura uma capa para o livro
              const capaUrl = await buscarCapa(
                livro.titulo,
                livro.autor
              );

              // Cria uma referência para o novo documento
              const novoLivro = doc(collection(db, 'livros'));

              lote.set(novoLivro, {
                titulo: livro.titulo,
                autor: livro.autor,
                genero: livro.genero,
                isbn: '',
                capaUrl: capaUrl,
                quantidadeTotal: 1,
quantidadeDisponivel: 1,
disponivel: true,
                criadoEm: serverTimestamp()
              });

              quantidadeAdicionada++;
            }

            // Só confirma o lote se houver livros novos
            if (quantidadeAdicionada > 0) {
              await lote.commit();
            }

            Alert.alert(
              'Migração concluída!',
              `${quantidadeAdicionada} livro(s) foram adicionados ao Firestore.`
            );

          } catch (erro) {
            console.log('Erro na migração:', erro);

            Alert.alert(
              'Erro',
              'Não foi possível migrar os livros. Verifique sua conexão e as regras do Firestore.'
            );

          } finally {
            setMigrando(false);
          }
        }
      }
    ]
  );
};

  // Limpa o formulário
  function limparFormulario() {
  setTitulo('');
  setAutor('');
  setGenero('');
  setIsbn('');
  setCapaUrl('');
  setQuantidadeTotal('1');
  setLivroEditando(null);
}

  // Preenche o formulário para edição
  function editarLivro(livro) {
  setTitulo(livro.titulo || '');
  setAutor(livro.autor || '');
  setGenero(livro.genero || '');
  setIsbn(livro.isbn || '');
  setCapaUrl(livro.capaUrl || '');

  setQuantidadeTotal(
    String(livro.quantidadeTotal ?? 1)
  );

  setLivroEditando(livro.id);
}

  // Cadastra ou atualiza um livro
  async function salvarLivro() {
  if (!titulo.trim() || !autor.trim() || !genero.trim()) {
    Alert.alert('Atenção', 'Preencha título, autor e gênero.');
    return;
  }

  const total = Number(quantidadeTotal);

  if (!Number.isInteger(total) || total < 1) {
    Alert.alert('Atenção', 'Informe uma quantidade válida de exemplares.');
    return;
  }

  try {
    setSalvando(true);

    let disponiveis = total;

    if (livroEditando) {
      const livroAtual = livros.find(
        (item) => item.id === livroEditando
      );

      const totalAntigo = Number(livroAtual?.quantidadeTotal ?? 1);

      const disponiveisAntigos = Number(
        livroAtual?.quantidadeDisponivel ??
        (livroAtual?.disponivel === false ? 0 : 1)
      );

      const ocupados = totalAntigo - disponiveisAntigos;

      if (total < ocupados) {
        Alert.alert(
          'Atenção',
          `Existem ${ocupados} exemplar(es) reservados ou emprestados. A quantidade total não pode ser menor que esse número.`
        );
        return;
      }

      disponiveis = total - ocupados;
    }

    const dadosLivro = {
      titulo: titulo.trim(),
      autor: autor.trim(),
      genero: genero.trim(),
      isbn: isbn.trim(),
      capaUrl: capaUrl.trim(),
      quantidadeTotal: total,
      quantidadeDisponivel: disponiveis,
      disponivel: disponiveis > 0,
    };

    if (livroEditando) {
      await updateDoc(
        doc(db, 'livros', livroEditando),
        dadosLivro
      );

      Alert.alert('Sucesso', 'Livro atualizado!');
    } else {
      await addDoc(collection(db, 'livros'), {
        ...dadosLivro,
        criadoEm: serverTimestamp(),
      });

      Alert.alert('Sucesso', 'Livro cadastrado!');
    }

    limparFormulario();

  } catch (erro) {
    console.log('Erro ao salvar livro:', erro);
    Alert.alert('Erro', 'Não foi possível salvar o livro.');
  } finally {
    setSalvando(false);
  }
}

  // Exclui um livro
  function confirmarExclusao(livro) {
    Alert.alert(
      'Excluir livro',
      `Deseja realmente excluir "${livro.titulo}"?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'livros', livro.id));

              Alert.alert('Sucesso', 'Livro excluído com sucesso!');

              if (livroEditando === livro.id) {
                limparFormulario();
              }

            } catch (erro) {
              console.log('Erro ao excluir livro:', erro);

              Alert.alert(
                'Erro',
                'Não foi possível excluir o livro.'
              );
            }
          },
        },
      ]
    );
  }

  if (carregando) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color="#145000" />
        <Text style={styles.textoCarregando}>
          Carregando acervo...
        </Text>
      </View>
    );
  }

  if (!ehAdmin) {
    return (
      <View style={styles.centralizado}>
        <Text style={styles.tituloAcesso}>
          Acesso não autorizado
        </Text>

        <Text style={styles.textoAcesso}>
          Somente administradores podem gerenciar os livros.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.conteudo}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.titulo}>
  GERENCIAR ACERVO
</Text>

<Text style={styles.subtitulo}>
  Cadastre, edite ou exclua livros.
</Text>

<TouchableOpacity
  style={styles.botaoMigrar}
  onPress={migrarLivrosAntigos}
  disabled={migrando}
>
  <Text style={styles.textoBotaoMigrar}>
    {migrando ? 'MIGRANDO LIVROS...' : 'MIGRAR LIVROS ANTIGOS'}
  </Text>
</TouchableOpacity>

      {/* FORMULÁRIO */}
      <View style={styles.formulario}>
        <Text style={styles.tituloFormulario}>
          {livroEditando ? 'Editar livro' : 'Cadastrar novo livro'}
        </Text>

        <Text style={styles.label}>Título *</Text>
        <TextInput
          style={styles.input}
          placeholder="Nome do livro"
          placeholderTextColor="#666"
          value={titulo}
          onChangeText={setTitulo}
        />

        <Text style={styles.label}>Autor *</Text>
        <TextInput
          style={styles.input}
          placeholder="Nome do autor"
          placeholderTextColor="#666"
          value={autor}
          onChangeText={setAutor}
        />

        <Text style={styles.label}>Gênero *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex.: Romance, Terror, Fantasia"
          placeholderTextColor="#666"
          value={genero}
          onChangeText={setGenero}
        />

        <Text style={styles.label}>ISBN</Text>
        <TextInput
          style={styles.input}
          placeholder="ISBN do livro (opcional)"
          placeholderTextColor="#666"
          value={isbn}
          onChangeText={setIsbn}
        />

        <Text style={styles.label}>URL da capa</Text>
        <TextInput
          style={styles.input}
          placeholder="https://..."
          placeholderTextColor="#666"
          value={capaUrl}
          onChangeText={setCapaUrl}
          autoCapitalize="none"
          keyboardType="url"
        />
<Text style={styles.label}>Quantidade de exemplares *</Text>

<TextInput
  style={styles.input}
  placeholder="Ex.: 5"
  placeholderTextColor="#666"
  value={quantidadeTotal}
  onChangeText={setQuantidadeTotal}
  keyboardType="numeric"
/>

        
        <TouchableOpacity
          style={[
            styles.botaoSalvar,
            salvando && styles.botaoDesativado,
          ]}
          onPress={salvarLivro}
          disabled={salvando}
          activeOpacity={0.8}
        >
          <Text style={styles.textoBotao}>
            {salvando
              ? 'SALVANDO...'
              : livroEditando
                ? 'SALVAR ALTERAÇÕES'
                : 'CADASTRAR LIVRO'}
          </Text>
        </TouchableOpacity>

        {livroEditando && (
          <TouchableOpacity
            style={styles.botaoCancelar}
            onPress={limparFormulario}
          >
            <Text style={styles.textoCancelar}>
              Cancelar edição
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* LISTA DE LIVROS */}
      <Text style={styles.tituloLista}>
        Livros cadastrados ({livros.length})
      </Text>

      {livros.length === 0 ? (
        <Text style={styles.semLivros}>
          Nenhum livro cadastrado ainda.
        </Text>
      ) : (
        livros.map((livro) => (
          <View key={livro.id} style={styles.cardLivro}>
            <Text style={styles.tituloLivro}>
              {livro.titulo}
            </Text>

            <Text style={styles.informacao}>
              Autor: {livro.autor}
            </Text>

            <Text style={styles.informacao}>
              Gênero: {livro.genero}
            </Text>

            <Text style={styles.informacao}>
              ISBN: {livro.isbn || 'Não informado'}
            </Text>

            <Text style={styles.informacao}>
  Exemplares totais: {livro.quantidadeTotal ?? 1}
</Text>

<Text style={styles.informacao}>
  Exemplares disponíveis: {
    livro.quantidadeDisponivel ??
    (livro.disponivel === false ? 0 : 1)
  }
</Text>

            <View style={styles.acoes}>
              <TouchableOpacity
                style={styles.botaoEditar}
                onPress={() => editarLivro(livro)}
              >
                <Text style={styles.textoBotaoAcao}>
                  Editar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botaoExcluir}
                onPress={() => confirmarExclusao(livro)}
              >
                <Text style={styles.textoBotaoAcao}>
                  Excluir
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#9BC583',
  },

  conteudo: {
    padding: 20,
    paddingBottom: 40,
  },

  centralizado: {
    flex: 1,
    backgroundColor: '#9BC583',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 25,
  },

  textoCarregando: {
    marginTop: 12,
    fontSize: 16,
    color: '#145000',
  },

  titulo: {
    fontSize: 27,
    fontWeight: '900',
    color: '#000',
    textAlign: 'center',
    fontFamily: 'serif',
  },

  subtitulo: {
    fontSize: 15,
    color: '#222',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 25,
  },

  formulario: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    padding: 18,
    borderRadius: 12,
    marginBottom: 30,
  },

  tituloFormulario: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#145000',
    marginBottom: 18,
  },

  label: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 6,
  },

  input: {
    height: 48,
    borderWidth: 1.5,
    borderColor: '#315D20',
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 5,
    paddingHorizontal: 12,
    fontSize: 15,
    color: '#000',
    marginBottom: 15,
  },

  botaoSalvar: {
    backgroundColor: '#145000',
    borderRadius: 25,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },

  botaoDesativado: {
    opacity: 0.6,
  },

  textoBotao: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },

  botaoCancelar: {
    marginTop: 12,
    alignItems: 'center',
    padding: 10,
  },

  textoCancelar: {
    color: '#145000',
    fontWeight: 'bold',
  },

  tituloLista: {
    fontSize: 22,
    fontWeight: '900',
    color: '#145000',
    marginBottom: 15,
  },

  semLivros: {
    textAlign: 'center',
    color: '#333',
    fontSize: 15,
    marginVertical: 20,
  },

  cardLivro: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },

  tituloLivro: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#145000',
    marginBottom: 8,
  },

  informacao: {
    fontSize: 14,
    color: '#333',
    marginBottom: 5,
  },

  acoes: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },

  botaoEditar: {
    flex: 1,
    backgroundColor: '#145000',
    borderRadius: 20,
    padding: 11,
    alignItems: 'center',
  },

  botaoExcluir: {
    flex: 1,
    backgroundColor: '#B00020',
    borderRadius: 20,
    padding: 11,
    alignItems: 'center',
  },

  textoBotaoAcao: {
    color: '#fff',
    fontWeight: 'bold',
  },

  tituloAcesso: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#145000',
    textAlign: 'center',
  },

  textoAcesso: {
    fontSize: 16,
    color: '#222',
    textAlign: 'center',
    marginTop: 12,
  },

  botaoMigrar: {
  backgroundColor: '#145000',
  padding: 14,
  borderRadius: 10,
  alignItems: 'center',
  marginVertical: 15
},

textoBotaoMigrar: {
  color: '#FFFFFF',
  fontWeight: 'bold',
  fontSize: 14
},
});
