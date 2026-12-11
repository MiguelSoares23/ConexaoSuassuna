
import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
  getDoc,
} from 'firebase/firestore';

import { auth, db } from '../firebaseConfig';

import MenuNavegacao from '../Components/MenuNavegacao';

export default function GerenciarAcervo({ navigation, route }) {
  const [tipoAtual, setTipoAtual] = useState(
    route?.params?.tipo || ''
  );

  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [genero, setGenero] = useState('');
  const [isbn, setIsbn] = useState('');
  const [capaUrl, setCapaUrl] = useState('');
  const [quantidade, setQuantidade] = useState('1');

  const [livros, setLivros] = useState([]);
  const [editandoId, setEditandoId] = useState(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // VERIFICAR O TIPO DO USUÁRIO
  useEffect(() => {
    async function verificarUsuario() {
      try {
        if (!auth.currentUser) {
          navigation.replace('SelecaoPerfil');
          return;
        }

        const usuarioRef = doc(
          db,
          'usuarios',
          auth.currentUser.uid
        );

        const usuarioSnap = await getDoc(usuarioRef);

        if (usuarioSnap.exists()) {
          const tipo = usuarioSnap.data().tipo;
          setTipoAtual(tipo);

          if (!['adm', 'bibliotecario'].includes(tipo)) {
            Alert.alert(
              'Acesso negado',
              'Somente administradores podem gerenciar o acervo.'
            );

            navigation.replace('Home');
          }
        }
      } catch (erro) {
        console.log('Erro ao verificar usuário:', erro);
      }
    }

    verificarUsuario();
  }, []);

  // BUSCAR LIVROS NO FIRESTORE
  useEffect(() => {
    const consulta = query(
      collection(db, 'livros'),
      orderBy('titulo', 'asc')
    );

    const unsubscribe = onSnapshot(
      consulta,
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

    return unsubscribe;
  }, []);

  // LIMPAR FORMULÁRIO
  function limparFormulario() {
    setTitulo('');
    setAutor('');
    setGenero('');
    setIsbn('');
    setCapaUrl('');
    setQuantidade('1');
    setEditandoId(null);
  }

  // CADASTRAR OU EDITAR LIVRO
  async function salvarLivro() {
    if (
      !titulo.trim() ||
      !autor.trim() ||
      !genero.trim() ||
      !quantidade.trim()
    ) {
      Alert.alert(
        'Atenção',
        'Preencha o título, autor, gênero e quantidade.'
      );
      return;
    }

    const novaQuantidade = Number(quantidade);

    if (
      !Number.isInteger(novaQuantidade) ||
      novaQuantidade < 1
    ) {
      Alert.alert(
        'Atenção',
        'Informe uma quantidade válida de exemplares.'
      );
      return;
    }

    if (!auth.currentUser) {
      Alert.alert('Erro', 'Faça login novamente.');
      return;
    }

    try {
      setSalvando(true);

      if (editandoId) {
        const livroAtual = livros.find(
          (livro) => livro.id === editandoId
        );

        const quantidadeAntiga = Number(
          livroAtual?.quantidade ?? 1
        );

        const disponiveisAntigos = Number(
          livroAtual?.disponiveis ??
          (livroAtual?.disponivel === false ? 0 : quantidadeAntiga)
        );

        // Exemplares que estão reservados ou emprestados
        const emUso = quantidadeAntiga - disponiveisAntigos;

        if (novaQuantidade < emUso) {
          Alert.alert(
            'Quantidade inválida',
            `Existem ${emUso} exemplar(es) em uso. A quantidade total não pode ser menor que esse número.`
          );
          return;
        }

        const novosDisponiveis = novaQuantidade - emUso;

        await updateDoc(doc(db, 'livros', editandoId), {
          titulo: titulo.trim(),
          autor: autor.trim(),
          genero: genero.trim(),
          isbn: isbn.trim(),
          capaUrl: capaUrl.trim(),
          quantidade: novaQuantidade,
          disponiveis: novosDisponiveis,
          disponivel: novosDisponiveis > 0,
        });

        Alert.alert('Sucesso', 'Livro atualizado!');
      } else {
        await addDoc(collection(db, 'livros'), {
          titulo: titulo.trim(),
          autor: autor.trim(),
          genero: genero.trim(),
          isbn: isbn.trim(),
          capaUrl: capaUrl.trim(),
          quantidade: novaQuantidade,
          disponiveis: novaQuantidade,
          disponivel: true,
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

  // CARREGAR DADOS PARA EDIÇÃO
  function editarLivro(livro) {
    setTitulo(livro.titulo || '');
    setAutor(livro.autor || '');
    setGenero(livro.genero || '');
    setIsbn(livro.isbn || '');
    setCapaUrl(livro.capaUrl || '');
    setQuantidade(String(livro.quantidade ?? 1));
    setEditandoId(livro.id);
  }

  // EXCLUIR LIVRO
  function excluirLivro(id) {
    Alert.alert(
      'Excluir livro',
      'Tem certeza de que deseja excluir este livro?',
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
              await deleteDoc(doc(db, 'livros', id));

              Alert.alert('Sucesso', 'Livro excluído!');

              if (editandoId === id) {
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.conteudo}
        showsVerticalScrollIndicator={false}
      >
        {/* CABEÇALHO */}
        <View style={styles.header}>
          <Text style={styles.tituloPagina}>
            GERENCIAR ACERVO
          </Text>

          <MenuNavegacao
            navigation={navigation}
            tipo={tipoAtual}
          />
        </View>

        {/* FORMULÁRIO */}
        <View style={styles.formulario}>
          <Text style={styles.tituloFormulario}>
            {editandoId ? 'Editar livro' : 'Cadastrar novo livro'}
          </Text>

          <Text style={styles.label}>Título do livro</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite o título"
            value={titulo}
            onChangeText={setTitulo}
          />

          <Text style={styles.label}>Autor</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite o autor"
            value={autor}
            onChangeText={setAutor}
          />

          <Text style={styles.label}>Gênero</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite o gênero"
            value={genero}
            onChangeText={setGenero}
          />

          <Text style={styles.label}>ISBN</Text>
          <TextInput
            style={styles.input}
            placeholder="Digite o ISBN (opcional)"
            value={isbn}
            onChangeText={setIsbn}
          />

          <Text style={styles.label}>URL da capa</Text>
          <TextInput
            style={styles.input}
            placeholder="Cole o link da imagem (opcional)"
            value={capaUrl}
            onChangeText={setCapaUrl}
            autoCapitalize="none"
          />

          <Text style={styles.label}>
            Quantidade total de exemplares
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Ex.: 5"
            value={quantidade}
            onChangeText={setQuantidade}
            keyboardType="numeric"
          />

          <TouchableOpacity
            style={styles.botaoSalvar}
            onPress={salvarLivro}
            disabled={salvando}
          >
            <Text style={styles.textoBotao}>
              {salvando
                ? 'Salvando...'
                : editandoId
                ? 'Salvar alterações'
                : 'Cadastrar livro'}
            </Text>
          </TouchableOpacity>

          {editandoId && (
            <TouchableOpacity
              style={styles.botaoCancelar}
              onPress={limparFormulario}
            >
              <Text style={styles.textoBotao}>
                Cancelar edição
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* LISTA DE LIVROS */}
        <Text style={styles.tituloLista}>
          Livros cadastrados
        </Text>

        {carregando ? (
          <ActivityIndicator size="large" color="#194900" />
        ) : livros.length === 0 ? (
          <Text style={styles.semLivros}>
            Nenhum livro cadastrado ainda.
          </Text>
        ) : (
          livros.map((livro) => {
            const total = Number(livro.quantidade ?? 1);

            const disponiveis = Number(
              livro.disponiveis ??
              (livro.disponivel === false ? 0 : total)
            );

            return (
              <View key={livro.id} style={styles.cartao}>
                <Text style={styles.tituloCartao}>
                  {livro.titulo}
                </Text>

                <Text style={styles.textoCartao}>
                  Autor: {livro.autor}
                </Text>

                <Text style={styles.textoCartao}>
                  Gênero: {livro.genero}
                </Text>

                {!!livro.isbn && (
                  <Text style={styles.textoCartao}>
                    ISBN: {livro.isbn}
                  </Text>
                )}

                <Text style={styles.textoQuantidade}>
                  Exemplares disponíveis: {disponiveis} de {total}
                </Text>

                <View style={styles.acoes}>
                  <TouchableOpacity
                    style={styles.botaoEditar}
                    onPress={() => editarLivro(livro)}
                  >
                    <Text style={styles.textoBotao}>
                      Editar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.botaoExcluir}
                    onPress={() => excluirLivro(livro.id)}
                  >
                    <Text style={styles.textoBotao}>
                      Excluir
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#9BC583',
  },

  conteudo: {
    padding: 18,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  tituloPagina: {
    fontSize: 22,
    fontWeight: '900',
    color: '#194900',
    flex: 1,
  },

  formulario: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 25,
  },

  tituloFormulario: {
    fontSize: 20,
    fontWeight: '900',
    color: '#194900',
    marginBottom: 18,
  },

  label: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#194900',
    marginBottom: 7,
  },

  input: {
    backgroundColor: '#F1F1F1',
    borderWidth: 1,
    borderColor: '#B5B5B5',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    marginBottom: 15,
  },

  botaoSalvar: {
    backgroundColor: '#194900',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
  },

  botaoCancelar: {
    backgroundColor: '#555555',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },

  tituloLista: {
    fontSize: 21,
    fontWeight: '900',
    color: '#194900',
    marginBottom: 15,
  },

  semLivros: {
    fontSize: 15,
    color: '#333333',
    textAlign: 'center',
    marginTop: 15,
  },

  cartao: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },

  tituloCartao: {
    fontSize: 18,
    fontWeight: '900',
    color: '#194900',
    marginBottom: 10,
  },

  textoCartao: {
    fontSize: 14,
    color: '#333333',
    marginBottom: 5,
  },

  textoQuantidade: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#194900',
    marginTop: 10,
  },

  acoes: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
  },

  botaoEditar: {
    flex: 1,
    backgroundColor: '#194900',
    padding: 10,
    borderRadius: 7,
    alignItems: 'center',
  },

  botaoExcluir: {
    flex: 1,
    backgroundColor: '#A30000',
    padding: 10,
    borderRadius: 7,
    alignItems: 'center',
  },

  textoBotao: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
