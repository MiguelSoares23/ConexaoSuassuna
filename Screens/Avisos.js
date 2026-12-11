
import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import MenuNavegacao from '../Components/MenuNavegacao';

import { auth, db } from '../firebaseConfig';

import {
  doc,
  getDoc,
  collection,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';

// AVISOS ANTIGOS MANTIDOS COMO EXEMPLOS
const avisosExemplo = [
  {
    id: 'exemplo1',
    titulo: 'Devoluções em Atraso',
    mensagem:
      'A partir de segunda-feira, iniciaremos a campanha "Páginas Limpas". Devolva seus livros atrasados sem o pagamento de multa administrativa. Aproveite para regularizar seu cadastro!',
    data: '14/04/2026',
    cor: '#FF2929',
    dataOrdenacao: new Date(2026, 3, 14),
  },
  {
    id: 'exemplo2',
    titulo: 'Clube do Livro',
    mensagem:
      'As inscrições para o debate de maio estão abertas! O tema do mês será "Literatura Contemporânea e Tecnologia". Garanta sua vaga!',
    data: '12/04/2026',
    cor: '#FFFFFF',
    dataOrdenacao: new Date(2026, 3, 12),
  },
  {
    id: 'exemplo3',
    titulo: 'Cuidado',
    mensagem:
      'Lembramos que não é permitido o consumo de alimentos ou bebidas (exceto água em garrafa fechada) próximo ao acervo físico para garantir a preservação das obras.',
    data: '10/04/2026',
    cor: '#FFF000',
    dataOrdenacao: new Date(2026, 3, 10),
  },
  {
    id: 'exemplo4',
    titulo: 'Horário Especial',
    mensagem:
      'No feriado da próxima sexta-feira, a biblioteca operará em regime de plantão, das 09h às 13h.',
    data: '08/04/2026',
    cor: '#FFFFFF',
    dataOrdenacao: new Date(2026, 3, 8),
  },
];

const coresAvisos = [
  '#FFFFFF',
  '#FFF000',
  '#FF2929',
];

function formatarData(data) {
  if (!data) return 'Data não disponível';

  const dataObjeto = data.toDate
    ? data.toDate()
    : new Date(data);

  return dataObjeto.toLocaleDateString('pt-BR');
}

export default function Avisos({ navigation, route }) {
  const { width } = useWindowDimensions();

  const [tipoAtual, setTipoAtual] = useState(
    route?.params?.tipo || ''
  );

  const [avisosBanco, setAvisosBanco] = useState([]);

  const larguraCartao = Math.min(width * 0.78, 260);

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
      } catch (error) {
        console.log('Erro ao buscar tipo do usuário:', error);
      }
    }

    buscarTipoUsuario();
  }, [tipoAtual]);

  // BUSCAR AVISOS DO FIRESTORE
  useEffect(() => {
    const consulta = query(
      collection(db, 'avisos'),
      orderBy('criadoEm', 'desc')
    );

    const unsubscribe = onSnapshot(
      consulta,
      (snapshot) => {
        const lista = snapshot.docs.map((item, index) => {
          const dados = item.data();

          return {
            id: item.id,
            titulo: dados.titulo,
            mensagem: dados.mensagem,
            data: formatarData(dados.criadoEm),
            dataOrdenacao: dados.criadoEm?.toDate
              ? dados.criadoEm.toDate()
              : new Date(0),
            cor: coresAvisos[index % coresAvisos.length],
          };
        });

        setAvisosBanco(lista);
      },
      (error) => {
        console.log('Erro ao carregar avisos:', error);
        Alert.alert(
          'Erro',
          'Não foi possível carregar os avisos cadastrados.'
        );
      }
    );

    return unsubscribe;
  }, []);

  const administrador = [
    'adm',
    'bibliotecario',
  ].includes(tipoAtual);

  // JUNTAR AVISOS DO BANCO COM OS EXEMPLOS
  const avisos = [
    ...avisosBanco,
    ...avisosExemplo,
  ].sort((a, b) => {
    return b.dataOrdenacao - a.dataOrdenacao;
  });

  // MOSTRAR AVISO MAIS RECENTE
  function mostrarMaisRecente() {
    if (avisos.length === 0) {
      Alert.alert('Avisos', 'Nenhum aviso cadastrado.');
      return;
    }

    const aviso = avisos[0];

    Alert.alert(
      'Aviso mais recente',
      `${aviso.titulo}\n\n${aviso.mensagem}\n\nData: ${aviso.data}`
    );
  }

  // ABRIR GERENCIAMENTO
  function abrirGerenciamento() {
    navigation.navigate('GerenciarAvisos', {
      tipo: tipoAtual,
    });
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'right', 'bottom', 'left']}
    >
      <KeyboardAvoidingView
        style={styles.teclado}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.conteudo}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* CABEÇALHO */}
          <View style={styles.header}>
            <Image
              source={require('../assets/jucaa.png')}
              style={styles.logo}
              resizeMode="contain"
            />

            <View style={{ flex: 1 }} />

            <MenuNavegacao
              navigation={navigation}
              tipo={tipoAtual}
            />
          </View>

          {/* TÍTULO E MAIS RECENTES */}
          <View style={styles.cabecalhoAvisos}>
            <Text style={styles.tituloPagina}>
              Painel de Avisos:
            </Text>

            <TouchableOpacity
              style={styles.botaoRecente}
              activeOpacity={0.8}
              onPress={mostrarMaisRecente}
            >
              <Text style={styles.textoRecente}>
                Mais recentes
              </Text>

              <Text style={styles.setaRecente}>↓</Text>
            </TouchableOpacity>
          </View>

          {/* CARTÕES DE AVISOS */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.listaAvisos}
          >
            {avisos.map((aviso) => (
              <View
                key={aviso.id}
                style={[
                  styles.cartao,
                  { width: larguraCartao },
                ]}
              >
                <Text
                  style={[
                    styles.tituloAviso,
                    { color: aviso.cor },
                  ]}
                >
                  {aviso.titulo}
                </Text>

                <Text
                  style={[
                    styles.mensagemAviso,
                    { color: aviso.cor },
                  ]}
                >
                  {aviso.mensagem}
                </Text>

                <Text
                  style={[
                    styles.dataAviso,
                    { color: aviso.cor },
                  ]}
                >
                  Data: {aviso.data}
                </Text>
              </View>
            ))}
          </ScrollView>

          <View style={styles.espacoInferior} />
        </ScrollView>

        {/* BOTÃO EXCLUSIVO DO ADMINISTRADOR */}
        {administrador && (
          <TouchableOpacity
            style={styles.botaoGerenciar}
            onPress={abrirGerenciamento}
            activeOpacity={0.8}
          >
            <Text style={styles.textoGerenciar}>
              Gerenciar avisos
            </Text>
          </TouchableOpacity>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#9BC583',
  },

  teclado: {
    flex: 1,
  },

  scroll: {
    flex: 1,
  },

  conteudo: {
    paddingBottom: 90,
  },

  header: {
    minHeight: 145,
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    paddingHorizontal: 12,
  },

  logo: {
    width: 100,
    height: 130,
  },

  cabecalhoAvisos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 15,
    marginBottom: 28,
    marginHorizontal: 12,
    gap: 8,
  },

  tituloPagina: {
    flex: 1,
    fontSize: 24,
    fontWeight: '900',
    color: '#000000',
  },

  botaoRecente: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#194900',
    borderRadius: 18,
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 5,
  },

  textoRecente: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },

  setaRecente: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },

  listaAvisos: {
    paddingHorizontal: 25,
    paddingRight: 50,
    gap: 35,
  },

  cartao: {
    minHeight: 275,
    backgroundColor: '#194900',
    paddingHorizontal: 9,
    paddingVertical: 19,
    justifyContent: 'flex-start',
  },

  tituloAviso: {
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 20,
  },

  mensagemAviso: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    flexShrink: 1,
  },

  dataAviso: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 'auto',
    paddingTop: 20,
  },

  espacoInferior: {
    height: 65,
  },

  botaoGerenciar: {
    position: 'absolute',
    right: 0,
    bottom: 12,
    backgroundColor: '#202020',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderTopLeftRadius: 25,
    borderBottomLeftRadius: 25,
    borderWidth: 1,
    borderColor: '#555555',
  },

  textoGerenciar: {
    color: '#FFFFFF',
    fontSize: 16,
    textDecorationLine: 'underline',
  },
});
