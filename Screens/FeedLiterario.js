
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
} from 'firebase/firestore';

import { auth, db } from '../firebaseConfig';
import MenuNavegacao from '../Components/MenuNavegacao';

export default function FeedLiterario({ navigation, route }) {
  const [titulo, setTitulo] = useState('');
  const [resenha, setResenha] = useState('');
  const [publicacoes, setPublicacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [publicando, setPublicando] = useState(false);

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
            tipo={route?.params?.tipo}
          />
        </View>

        <Text style={styles.subtitulo}>
          Compartilhe suas experiências literárias!
        </Text>

        {/* FORMULÁRIO */}
        <View style={styles.formulario}>

          <Text style={styles.tituloFormulario}>
            Escreva uma resenha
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
            onPress={publicarResenha}
            disabled={publicando}
          >
            {publicando ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.textoBotao}>
                Publicar resenha
              </Text>
            )}
          </TouchableOpacity>

        </View>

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
            Ainda não existem resenhas. Seja o primeiro a publicar!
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

  textoBotao: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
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
