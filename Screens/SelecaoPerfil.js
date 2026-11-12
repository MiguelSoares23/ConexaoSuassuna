
import React from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

export default function SelecaoPerfil({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* LOGO */}
        <Image
          source={require('../assets/jucaa.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        {/* TÍTULO */}
        <Text style={styles.titulo}>
          Olá, antes de prosseguir, nos informe se você é:
        </Text>

        {/* BOTÕES */}
        <View style={styles.botoes}>

          {/* ADMINISTRADOR */}
          <TouchableOpacity
            style={styles.botao}
            onPress={() =>
              navigation.navigate('Login', {
                perfilSelecionado: 'adm',
              })
            }
            activeOpacity={0.8}
          >
            <Text style={styles.textoBotao}>
              Administrador
            </Text>
          </TouchableOpacity>

          {/* USUÁRIO */}
          <TouchableOpacity
            style={styles.botao}
            onPress={() =>
              navigation.navigate('Login', {
                perfilSelecionado: 'usuario',
              })
            }
            activeOpacity={0.8}
          >
            <Text style={styles.textoBotao}>
              Usuário
            </Text>
          </TouchableOpacity>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  // TELA
  container: {
    flex: 1,
    backgroundColor: '#9BC583',
  },

  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 30,
  },

  // LOGO
  logo: {
    width: 180,
    height: 150,
    marginBottom: 20,
  },

  // TÍTULO
  titulo: {
    fontSize: 30,
    fontWeight: '900',
    fontFamily: 'serif',
    color: '#000',
    textAlign: 'center',
    marginBottom: 45,
    maxWidth: 450,
  },

  // BOTÕES
  botoes: {
    width: '100%',
    maxWidth: 450,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },

  botao: {
    flex: 1,
    minHeight: 65,
    backgroundColor: '#222222',
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },

  textoBotao: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    textDecorationLine: 'underline',
  },

});
