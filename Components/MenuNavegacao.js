
import React, { useState } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

import { signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';

export default function MenuNavegacao({ navigation, tipo }) {
  const [aberto, setAberto] = useState(false);

  function navegar(tela) {
    setAberto(false);
    navigation.navigate(tela);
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

          <TouchableOpacity onPress={() => navegar('Acervo')}>
            <Text style={styles.opcao}>Acervo</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => navegar('Avisos')}>
            <Text style={styles.opcao}>Avisos</Text>
          </TouchableOpacity>

          {tipo === 'adm' && (
            <TouchableOpacity
              onPress={() => navegar('GerenciarAcervo')}
            >
              <Text style={styles.opcao}>Gerenciar acervo</Text>
            </TouchableOpacity>
          )}

          {tipo === 'adm' && (
  <TouchableOpacity
    onPress={() => navegar('GerenciarReservas')}
  >
    <Text style={styles.opcao}>Gerenciar reservas</Text>
  </TouchableOpacity>
)}

          <TouchableOpacity
            onPress={() => navegar('MinhasReservas')}
          >
            <Text style={styles.opcao}>Minhas reservas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navegar('FeedLiterario')}
          >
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
    width: 190,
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
