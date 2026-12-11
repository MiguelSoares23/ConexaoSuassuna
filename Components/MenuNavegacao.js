
import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import { signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

import { auth, db } from '../firebaseConfig';

export default function MenuNavegacao({ navigation, tipo }) {
  const [aberto, setAberto] = useState(false);
  const [tipoAtual, setTipoAtual] = useState(tipo || '');

  useEffect(() => {
    setTipoAtual(tipo || '');

    async function buscarTipoUsuario() {
      try {
        const usuario = auth.currentUser;

        if (!usuario) return;

        const usuarioRef = doc(db, 'usuarios', usuario.uid);
        const usuarioSnap = await getDoc(usuarioRef);

        if (usuarioSnap.exists()) {
          setTipoAtual(usuarioSnap.data().tipo);
        }
      } catch (erro) {
        console.log('Erro ao verificar tipo do usuário:', erro);
      }
    }

    if (!tipo) {
      buscarTipoUsuario();
    }
  }, [tipo]);

  function navegar(tela) {
    setAberto(false);

    navigation.navigate(tela, {
      tipo: tipoAtual,
    });
  }

  async function sair() {
    try {
      await signOut(auth);
      setAberto(false);
      navigation.replace('SelecaoPerfil');
    } catch (erro) {
      alert('Não foi possível sair da conta.');
    }
  }

  const administrador = ['adm', 'bibliotecario'].includes(tipoAtual);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.botao}
        onPress={() => setAberto(!aberto)}
        activeOpacity={0.7}
      >
        <Text style={styles.icone}>☰</Text>
      </TouchableOpacity>

      {aberto && (
        <View style={styles.menu}>
          <TouchableOpacity onPress={() => navegar('Home')}>
            <Text style={styles.opcao}>Início</Text>
          </TouchableOpacity>

          {administrador ? (
            <>
              <TouchableOpacity onPress={() => navegar('Avisos')}>
                <Text style={styles.opcao}>Avisos</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navegar('GerenciarAvisos')}>
                <Text style={styles.opcao}>Gerenciar avisos</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navegar('GerenciarAcervo')}>
                <Text style={styles.opcao}>Gerenciar acervo</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navegar('GerenciarReservas')}>
                <Text style={styles.opcao}>Gerenciar reservas</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity onPress={() => navegar('Acervo')}>
                <Text style={styles.opcao}>Acervo</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navegar('Avisos')}>
                <Text style={styles.opcao}>Avisos</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navegar('MinhasReservas')}>
                <Text style={styles.opcao}>Minhas reservas</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity onPress={() => navegar('FeedLiterario')}>
            <Text style={styles.opcao}>Feed literário</Text>
          </TouchableOpacity>

          <View style={styles.linha} />

          <TouchableOpacity onPress={sair}>
            <Text style={styles.opcaoSair}>Sair da conta</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    zIndex: 10,
  },

  botao: {
    padding: 10,
  },

  icone: {
    fontSize: 30,
    color: '#145000',
    fontWeight: 'bold',
  },

  menu: {
    position: 'absolute',
    top: 50,
    right: 0,
    width: 200,
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingVertical: 8,
    elevation: 8,
    zIndex: 20,
  },

  opcao: {
    color: '#145000',
    fontSize: 15,
    fontWeight: '600',
    paddingVertical: 12,
    paddingHorizontal: 15,
  },

  linha: {
    height: 1,
    backgroundColor: '#ddd',
    marginVertical: 5,
  },

  opcaoSair: {
    color: '#B00020',
    fontSize: 15,
    fontWeight: 'bold',
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
});
