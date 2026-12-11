
import React, { useState, useEffect } from 'react';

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

import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
  doc,
  getDoc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';

import { auth, db } from '../firebaseConfig';
import MenuNavegacao from '../Components/MenuNavegacao';

export default function FeedLiterario({ navigation, route }) {
  const [tipoAtual, setTipoAtual] = useState(
    route?.params?.tipo || ''
  );

  const [titulo, setTitulo] = useState('');
  const [resenha, setResenha] = useState('');

  const [publicacoes, setPublicacoes] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [publicando, setPublicando] = useState(false);

  const [editandoId, setEditandoId] = useState(null);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const administrador = ['adm', 'bibliotecario'].includes(tipoAtual);

  // BUSCAR TIPO DO USUÁRIO
  useEffect(() => {
    async function buscarTipoUsuario() {
      if (tipoAtual || !auth.currentUser) return;

      try {
        const usuarioRef = doc(
          db,
          'usuarios',
          auth.currentUser.uid
        );

        const usuarioSnap = await getDoc(usuarioRef);

        if (usuarioSnap.exists()) {
          setTipoAtual(usuarioSnap.data().tipo || '');
        }
      } catch (erro) {
        console.log('Erro ao buscar tipo do usuário:', erro);
      }
    }

    buscarTipoUsuario();
  }, [tipoAtual]);

  // BUSCAR PUBLICAÇÕES
  useEffect(() => {
    const consulta = query(
      collection(db, 'resenhas'),
      orderBy('criadoEm', 'desc')
    );

    const cancelar = onSnapshot(
      consulta,
      (snapshot) => {
        const lista = snapshot.docs.map((documento) => ({
          id: documento.id,
          ...documento.data(),
        }));

        setPublicacoes(lista);
        setCarregando(false);
      },
      (erro) => {
        console.log('Erro ao carregar resenhas:', erro);
        setCarregando(false);
      }
    );

    return () => cancelar();
  }, []);

  // PUBLICAR RESENHA
  async function publicarResenha() {
    if (administrador) {
      Alert.alert(
        'Acesso não permitido',
        'Administradores podem editar e excluir resenhas, mas não publicá-las.'
      );
      return;
    }

    if (!titulo.trim() || !resenha.trim()) {
      Alert.alert('Atenção', 'Preencha o título e a resenha.');
      return;
    }

    const usuario = auth.currentUser;

    if (!usuario) {
      Alert.alert('Erro', 'Você precisa estar conectado.');
      return;
    }

    try {
      setPublicando(true);

      await addDoc(collection(db, 'resenhas'), {
        tituloLivro: titulo.trim(),
        texto: resenha.trim(),
        usuarioId: usuario.uid,
        nomeUsuario: usuario.displayName || 'Estudante',
        criadoEm: serverTimestamp(),
      });

      setTitulo('');
      setResenha('');

      Alert.alert('Sucesso', 'Sua resenha foi publicada!');
    } catch (erro) {
      console.log('Erro ao publicar resenha:', erro);
      Alert.alert('Erro', 'Não foi possível publicar sua resenha.');
    } finally {
      setPublicando(false);
    }
  }

  // ABRIR RESENHA PARA EDIÇÃO
  function editarResenha(item) {
    setTitulo(item.tituloLivro || '');
    setResenha(item.texto || '');
    setEditandoId(item.id);
  }

  // SALVAR ALTERAÇÕES DA RESENHA
  async function salvarEdicao() {
    if (!administrador) {
      Alert.alert('Acesso negado', 'Somente administradores podem editar resenhas.');
      return;
    }

    if (!titulo.trim() || !resenha.trim()) {
      Alert.alert('Atenção', 'Preencha o título e a resenha.');
      return;
    }

    try {
      setSalvandoEdicao(true);

      await updateDoc(doc(db, 'resenhas', editandoId), {
        tituloLivro: titulo.trim(),
        texto: resenha.trim(),
        atualizadoEm: serverTimestamp(),
      });

      setTitulo('');
      setResenha('');
      setEditandoId(null);

      Alert.alert('Sucesso', 'Resenha atualizada!');
    } catch (erro) {
      console.log('Erro ao editar resenha:', erro);
      Alert.alert('Erro', 'Não foi possível atualizar a resenha.');
    } finally {
      setSalvandoEdicao(false);
    }
  }

  // CANCELAR EDIÇÃO
  function cancelarEdicao() {
    setTitulo('');
    setResenha('');
    setEditandoId(null);
  }

  // EXCLUIR RESENHA
  function excluirResenha(id) {
    if (!administrador) {
      Alert.alert('Acesso negado', 'Somente administradores podem excluir resenhas.');
      return;
    }

    Alert.alert(
      'Excluir resenha',
      'Tem certeza de que deseja excluir esta publicação?',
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
              await deleteDoc(doc(db, 'resenhas', id));

              if (editandoId === id) {
                cancelarEdicao();
              }

              Alert.alert('Sucesso', 'Resenha excluída!');
            } catch (erro) {
              console.log('Erro ao excluir resenha:', erro);
              Alert.alert('Erro', 'Não foi possível excluir a resenha.');
            }
          },
        },
      ]
    );
  }

  // FORMATAR DATA
  function formatarData(data) {
    if (!data) return 'Agora';

    const dataFormatada = data.toDate
      ? data.toDate()
      : new Date(data);

    return dataFormatada.toLocaleDateString('pt-BR');
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.conteudo}
      >
        {/* CABEÇALHO */}
        <View style={styles.header}>
          <Text style={styles.tituloPagina}>
            Feed Literário
          </Text>

          <MenuNavegacao
            navigation={navigation}
            tipo={tipoAtual}
          />
        </View>

        <Text style={styles.subtitulo}>
          Compartilhe suas experiências literárias!
        </Text>

        {/* FORMULÁRIO */}
        {(!administrador || editandoId !== null) && (
          <View style={styles.formulario}>
            <Text style={styles.tituloFormulario}>
              {administrador
                ? 'Editar resenha'
                : 'Escreva uma resenha'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Nome do livro"
              placeholderTextColor="#777"
              value={titulo}
              onChangeText={setTitulo}
            />

            <TextInput
              style={styles.textarea}
              placeholder="Conte o que achou da leitura..."
              placeholderTextColor="#777"
              value={resenha}
              onChangeText={setResenha}
              multiline
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={styles.botaoPublicar}
              onPress={
                administrador ? salvarEdicao : publicarResenha
              }
              disabled={publicando || salvandoEdicao}
            >
              {(publicando || salvandoEdicao) ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.textoBotao}>
                  {administrador
                    ? 'Salvar alterações'
                    : 'Publicar resenha'}
                </Text>
              )}
            </TouchableOpacity>

            {administrador && (
              <TouchableOpacity
                style={styles.botaoCancelar}
                onPress={cancelarEdicao}
              >
                <Text style={styles.textoBotao}>
                  Cancelar edição
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {administrador && (
          <Text style={styles.avisoAdministrador}>
            Modo administrador: você pode editar e excluir qualquer
            resenha publicada, mas não pode publicar novas.
          </Text>
        )}

        {/* PUBLICAÇÕES */}
        <Text style={styles.tituloPublicacoes}>
          Resenhas dos leitores
        </Text>

        {carregando ? (
          <ActivityIndicator
            size="large"
            color="#145000"
            style={{ marginTop: 25 }}
          />
        ) : publicacoes.length === 0 ? (
          <Text style={styles.semPublicacoes}>
            Ainda não existem resenhas publicadas.
          </Text>
        ) : (
          publicacoes.map((item) => (
            <View key={item.id} style={styles.cardResenha}>
              <Text style={styles.nomeLivro}>
                📖 {item.tituloLivro}
              </Text>

              <Text style={styles.autor}>
                Por: {item.nomeUsuario || 'Estudante'}
              </Text>

              <Text style={styles.textoResenha}>
                {item.texto}
              </Text>

              <Text style={styles.data}>
                Publicado em: {formatarData(item.criadoEm)}
              </Text>

              {/* AÇÕES DO ADMINISTRADOR */}
              {administrador && (
                <View style={styles.acoes}>
                  <TouchableOpacity
                    style={styles.botaoEditar}
                    onPress={() => editarResenha(item)}
                  >
                    <Text style={styles.textoBotao}>
                      Editar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.botaoExcluir}
                    onPress={() => excluirResenha(item.id)}
                  >
                    <Text style={styles.textoBotao}>
                      Excluir
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))
        )}

        <View style={{ height: 25 }} />
      </ScrollView>

      {/* RODAPÉ */}
      <View style={styles.footer}>
        <Text style={styles.footerTexto}>
          Biblioteca Ariano Suassuna
        </Text>

        <Text style={styles.footerSubtexto}>
          IFPE - Campus Jaboatão dos Guararapes
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#9BC583',
  },

  conteudo: {
    paddingBottom: 15,
  },

  header: {
    minHeight: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 15,
  },

  tituloPagina: {
    fontSize: 25,
    fontWeight: '900',
    color: '#145000',
  },

  subtitulo: {
    fontSize: 15,
    color: '#145000',
    marginHorizontal: 22,
    marginBottom: 20,
  },

  formulario: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    padding: 15,
    borderRadius: 8,
  },

  tituloFormulario: {
    fontSize: 19,
    fontWeight: '900',
    color: '#145000',
    marginBottom: 15,
  },

  input: {
    backgroundColor: '#F0F0F0',
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
    color: '#000',
  },

  textarea: {
    backgroundColor: '#F0F0F0',
    borderRadius: 6,
    padding: 12,
    minHeight: 110,
    color: '#000',
    marginBottom: 12,
  },

  botaoPublicar: {
    backgroundColor: '#145000',
    padding: 13,
    borderRadius: 6,
    alignItems: 'center',
  },

  botaoCancelar: {
    backgroundColor: '#555555',
    padding: 13,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 10,
  },

  textoBotao: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },

  avisoAdministrador: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 15,
    marginTop: 15,
    padding: 14,
    borderRadius: 8,
    color: '#145000',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },

  tituloPublicacoes: {
    fontSize: 21,
    fontWeight: '900',
    color: '#000',
    marginHorizontal: 20,
    marginTop: 30,
    marginBottom: 15,
  },

  semPublicacoes: {
    marginHorizontal: 20,
    color: '#145000',
    fontSize: 14,
  },

  cardResenha: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 15,
    borderRadius: 8,
  },

  nomeLivro: {
    fontSize: 18,
    fontWeight: '900',
    color: '#145000',
  },

  autor: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    marginBottom: 12,
  },

  textoResenha: {
    fontSize: 14,
    color: '#222',
    lineHeight: 21,
  },

  data: {
    fontSize: 11,
    color: '#777',
    marginTop: 12,
    textAlign: 'right',
  },

  acoes: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
  },

  botaoEditar: {
    flex: 1,
    backgroundColor: '#145000',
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

  footer: {
    height: 70,
    backgroundColor: '#145000',
    alignItems: 'center',
    justifyContent: 'center',
  },

  footerTexto: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
  },

  footerSubtexto: {
    color: '#fff',
    fontSize: 10,
    marginTop: 4,
  },
});
