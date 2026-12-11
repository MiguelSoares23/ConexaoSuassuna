
import React, { useState, useEffect } from 'react';
import MenuNavegacao from '../Components/MenuNavegacao';

import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';

import {
  collection,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';

import { db } from '../firebaseConfig';

export default function Home({ navigation, route }) {
  const [livros, setLivros] = useState([]);
  const [avisos, setAvisos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoAvisos, setCarregandoAvisos] = useState(true);

  // BUSCAR LIVROS DO FIRESTORE
  useEffect(() => {
    const referencia = collection(db, 'livros');

    const cancelar = onSnapshot(
      referencia,
      (snapshot) => {
        const lista = snapshot.docs.map((documento) => ({
          id: documento.id,
          ...documento.data(),
        }));

        lista.sort((a, b) =>
          (a.titulo || '').localeCompare(b.titulo || '')
        );

        setLivros(lista);
        setCarregando(false);
      },
      (erro) => {
        console.log('Erro ao carregar livros:', erro);
        setCarregando(false);
      }
    );

    return () => cancelar();
  }, []);

  // BUSCAR AVISOS REAIS DO FIRESTORE
  useEffect(() => {
    const consulta = query(
      collection(db, 'avisos'),
      orderBy('criadoEm', 'desc')
    );

    const cancelar = onSnapshot(
      consulta,
      (snapshot) => {
        const lista = snapshot.docs.map((documento) => ({
          id: documento.id,
          ...documento.data(),
        }));

        setAvisos(lista);
        setCarregandoAvisos(false);
      },
      (erro) => {
        console.log('Erro ao carregar avisos:', erro);
        setCarregandoAvisos(false);
      }
    );

    return () => cancelar();
  }, []);

  // ABRIR O ACERVO
  function abrirAcervo() {
    navigation.navigate('Acervo', {
      tipo: route?.params?.tipo,
    });
  }

  // ABRIR AVISO SELECIONADO
  function abrirAviso(aviso) {
    navigation.navigate('Avisos', {
      tipo: route?.params?.tipo,
      avisoId: aviso.id,
    });
  }

  // FORMATAR DATA DO AVISO
  function formatarData(data) {
    if (!data) return 'Data não disponível';

    return data.toDate().toLocaleDateString('pt-BR');
  }

  // MONTAR ENDEREÇO DA CAPA
  function obterCapa(livro) {
    if (livro.capaUrl) {
      return { uri: livro.capaUrl };
    }

    const isbn = livro.isbn || livro.ISBN;

    if (isbn) {
      return {
        uri: `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`,
      };
    }

    return require('../assets/jucaa.png');
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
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
            tipo={route?.params?.tipo}
          />
        </View>

        {/* PESQUISA */}
        <View style={styles.pesquisaContainer}>
          <TextInput
            style={styles.pesquisa}
            placeholder="Pesquisar livros..."
            placeholderTextColor="#B8C9B0"
            onFocus={abrirAcervo}
          />

          <Text style={styles.lupa}>🔍</Text>
        </View>

        {/* LIVROS DO FIRESTORE */}
        <View style={styles.secao}>
          <Text style={styles.tituloSecao}>
            Livros Populares:
          </Text>

          {carregando ? (
            <ActivityIndicator
              size="large"
              color="#145000"
              style={{ marginVertical: 25 }}
            />
          ) : livros.length === 0 ? (
            <Text style={styles.mensagem}>
              Nenhum livro cadastrado no acervo ainda.
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listaLivros}
            >
              {livros.map((livro) => (
                <TouchableOpacity
                  key={livro.id}
                  style={styles.cardLivro}
                  onPress={abrirAcervo}
                >
                  <Image
                    source={obterCapa(livro)}
                    style={styles.capa}
                    resizeMode="cover"
                  />

                  <Text
                    style={styles.nomeLivro}
                    numberOfLines={2}
                  >
                    {livro.titulo || 'Livro sem título'}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        {/* AVISOS REAIS */}
        <View style={styles.secaoAvisos}>
          <Text style={styles.tituloSecao}>
            Avisos Recentes:
          </Text>

          {carregandoAvisos ? (
            <ActivityIndicator
              size="large"
              color="#145000"
              style={{ marginVertical: 20 }}
            />
          ) : avisos.length === 0 ? (
            <Text style={styles.mensagem}>
              Nenhum aviso publicado no momento.
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.listaAvisos}
            >
              {avisos.slice(0, 6).map((aviso) => (
                <TouchableOpacity
                  key={aviso.id}
                  style={styles.cardAviso}
                  activeOpacity={0.75}
                  onPress={() => abrirAviso(aviso)}
                >
                  <Text
                    style={styles.tituloAviso}
                    numberOfLines={2}
                  >
                    {aviso.titulo}
                  </Text>

                  <Text
                    style={styles.textoAviso}
                    numberOfLines={3}
                  >
                    {aviso.mensagem}
                  </Text>

                  <Text style={styles.dataAviso}>
                    {formatarData(aviso.criadoEm)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>

        <View style={styles.espacoFooter} />
      </ScrollView>

      {/* RODAPÉ FIXO */}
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

  scrollView: {
    flex: 1,
  },

  scroll: {
    paddingBottom: 0,
  },

  header: {
    width: '100%',
    minHeight: 105,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 8,
  },

  logo: {
    width: 135,
    height: 100,
    resizeMode: 'contain',
  },

  pesquisaContainer: {
    height: 40,
    marginHorizontal: 15,
    marginTop: 5,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },

  pesquisa: {
    flex: 1,
    height: 38,
    backgroundColor: '#145000',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingRight: 45,
    color: '#fff',
    fontSize: 14,
  },

  lupa: {
    position: 'absolute',
    right: 14,
    fontSize: 17,
  },

  secao: {
    marginTop: 5,
  },

  secaoAvisos: {
    marginTop: 35,
  },

  tituloSecao: {
    fontSize: 21,
    fontWeight: '900',
    color: '#000',
    marginLeft: 25,
    marginBottom: 14,
  },

  mensagem: {
    marginHorizontal: 25,
    color: '#145000',
    fontSize: 14,
    marginBottom: 20,
  },

  listaLivros: {
    paddingHorizontal: 8,
  },

  cardLivro: {
    width: 115,
    minHeight: 175,
    backgroundColor: '#145000',
    marginHorizontal: 6,
    borderRadius: 3,
    padding: 7,
    alignItems: 'center',
  },

  capa: {
    width: '100%',
    height: 125,
    resizeMode: 'cover',
  },

  nomeLivro: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
  },

  listaAvisos: {
    paddingHorizontal: 8,
  },

  cardAviso: {
    width: 175,
    minHeight: 125,
    backgroundColor: '#145000',
    marginHorizontal: 6,
    padding: 10,
    borderRadius: 3,
    justifyContent: 'space-between',
  },

  tituloAviso: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    marginBottom: 7,
  },

  textoAviso: {
    color: '#FFFFFF',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },

  dataAviso: {
    color: '#FFFFFF',
    fontSize: 10,
    marginTop: 10,
    textAlign: 'right',
  },

  espacoFooter: {
    height: 25,
  },

  footer: {
    width: '100%',
    height: 70,
    backgroundColor: '#145000',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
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
