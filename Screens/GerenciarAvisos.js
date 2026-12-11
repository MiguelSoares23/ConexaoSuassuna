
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
} from 'firebase/firestore';

import { auth, db } from '../firebaseConfig';
import MenuNavegacao from '../Components/MenuNavegacao';

export default function GerenciarAvisos({ navigation, route }) {
  const [tipoAtual, setTipoAtual] = useState(route?.params?.tipo || '');
  const [titulo, setTitulo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [avisos, setAvisos] = useState([]);
  const [editandoId, setEditandoId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const consulta = query(
      collection(db, 'avisos'),
      orderBy('criadoEm', 'desc')
    );

    const unsubscribe = onSnapshot(
      consulta,
      (snapshot) => {
        const lista = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setAvisos(lista);
        setCarregando(false);
      },
      (error) => {
        console.log('Erro ao carregar avisos:', error);
        Alert.alert('Erro', 'Não foi possível carregar os avisos.');
        setCarregando(false);
      }
    );

    return unsubscribe;
  }, []);

  async function salvarAviso() {
    if (!titulo.trim() || !mensagem.trim()) {
      Alert.alert('Atenção', 'Preencha o título e a mensagem.');
      return;
    }

    if (!auth.currentUser) {
      Alert.alert('Erro', 'Faça login novamente.');
      return;
    }

    try {
      setSalvando(true);

      if (editandoId) {
        await updateDoc(doc(db, 'avisos', editandoId), {
          titulo: titulo.trim(),
          mensagem: mensagem.trim(),
          atualizadoEm: serverTimestamp(),
        });

        Alert.alert('Sucesso', 'Aviso atualizado!');
      } else {
        await addDoc(collection(db, 'avisos'), {
          titulo: titulo.trim(),
          mensagem: mensagem.trim(),
          usuarioId: auth.currentUser.uid,
          criadoEm: serverTimestamp(),
        });

        Alert.alert('Sucesso', 'Aviso publicado!');
      }

      limparFormulario();
    } catch (error) {
      console.log('Erro ao salvar aviso:', error);
      Alert.alert('Erro', 'Não foi possível salvar o aviso.');
    } finally {
      setSalvando(false);
    }
  }

  function editarAviso(aviso) {
    setTitulo(aviso.titulo || '');
    setMensagem(aviso.mensagem || '');
    setEditandoId(aviso.id);
  }

  function limparFormulario() {
    setTitulo('');
    setMensagem('');
    setEditandoId(null);
  }

  function excluirAviso(id) {
    Alert.alert(
      'Excluir aviso',
      'Tem certeza de que deseja excluir este aviso?',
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
              await deleteDoc(doc(db, 'avisos', id));
              Alert.alert('Sucesso', 'Aviso excluído!');
              if (editandoId === id) {
                limparFormulario();
              }
            } catch (error) {
              console.log('Erro ao excluir aviso:', error);
              Alert.alert('Erro', 'Não foi possível excluir o aviso.');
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
        <View style={styles.header}>
          <Text style={styles.tituloPagina}>Gerenciar Avisos</Text>

          <MenuNavegacao
            navigation={navigation}
            tipo={tipoAtual}
          />
        </View>

        <View style={styles.formulario}>
          <Text style={styles.tituloFormulario}>
            {editandoId ? 'Editar aviso' : 'Publicar novo aviso'}
          </Text>

          <Text style={styles.label}>Título do aviso</Text>

          <TextInput
            style={styles.input}
            placeholder="Digite o título"
            value={titulo}
            onChangeText={setTitulo}
            maxLength={100}
          />

          <Text style={styles.label}>Mensagem</Text>

          <TextInput
            style={[styles.input, styles.inputMensagem]}
            placeholder="Digite a mensagem do aviso"
            value={mensagem}
            onChangeText={setMensagem}
            multiline
            textAlignVertical="top"
            maxLength={1500}
          />

          <TouchableOpacity
            style={styles.botaoSalvar}
            onPress={salvarAviso}
            disabled={salvando}
          >
            <Text style={styles.textoBotao}>
              {salvando
                ? 'Salvando...'
                : editandoId
                ? 'Salvar alterações'
                : 'Publicar aviso'}
            </Text>
          </TouchableOpacity>

          {editandoId && (
            <TouchableOpacity
              style={styles.botaoCancelar}
              onPress={limparFormulario}
            >
              <Text style={styles.textoBotao}>Cancelar edição</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.tituloLista}>Avisos publicados</Text>

        {carregando ? (
          <ActivityIndicator size="large" color="#194900" />
        ) : avisos.length === 0 ? (
          <Text style={styles.semAvisos}>
            Nenhum aviso publicado ainda.
          </Text>
        ) : (
          avisos.map((aviso) => (
            <View key={aviso.id} style={styles.cartao}>
              <Text style={styles.tituloCartao}>
                {aviso.titulo}
              </Text>

              <Text style={styles.mensagemCartao}>
                {aviso.mensagem}
              </Text>

              <View style={styles.acoes}>
                <TouchableOpacity
                  style={styles.botaoEditar}
                  onPress={() => editarAviso(aviso)}
                >
                  <Text style={styles.textoBotao}>Editar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.botaoExcluir}
                  onPress={() => excluirAviso(aviso.id)}
                >
                  <Text style={styles.textoBotao}>Excluir</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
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
    fontSize: 23,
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

  inputMensagem: {
    minHeight: 120,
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

  semAvisos: {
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

  mensagemCartao: {
    fontSize: 15,
    color: '#333333',
    lineHeight: 21,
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
