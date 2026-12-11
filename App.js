
import React from 'react';

import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import Login from './Screens/Login';
import Cadastro from './Screens/Cadastro';
import Home from './Screens/Home';
import Acervo from './Screens/Acervo';
import Avisos from './Screens/Avisos';
import SelecaoPerfil from './Screens/SelecaoPerfil';
import GerenciarAcervo from './Screens/GerenciarAcervo';
import MinhasReservas from './Screens/MinhasReservas';
import GerenciarReservas from './Screens/GerenciarReservas';
import FeedLiterario from './Screens/FeedLiterario';
import GerenciarAvisos from './Screens/GerenciarAvisos';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="SelecaoPerfil"
        screenOptions={{
          headerShown: false,
        }}
      >

        <Stack.Screen name="SelecaoPerfil" component={SelecaoPerfil} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Cadastro" component={Cadastro} />
        <Stack.Screen name="Home" component={Home} />
        <Stack.Screen name="Acervo" component={Acervo} />
        <Stack.Screen name="Avisos" component={Avisos} />
        <Stack.Screen name="GerenciarAcervo" component={GerenciarAcervo} />
        <Stack.Screen name="MinhasReservas" component={MinhasReservas} />
        <Stack.Screen name="GerenciarReservas" component={GerenciarReservas} />
        <Stack.Screen name="FeedLiterario" component={FeedLiterario} />
        <Stack.Screen name="GerenciarAvisos" component={GerenciarAvisos} />

      </Stack.Navigator>
    </NavigationContainer>
  );
}
