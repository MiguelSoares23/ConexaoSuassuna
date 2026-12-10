
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';

import {
  collection,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';

import { auth, db } from '../firebaseConfig';
import MenuNavegacao from '../Components/MenuNavegacao';

export default function MinhasReservas({ navigation, route }) {
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const usuario = auth.currentUser;

    if (!usuario) {
      Alert.alert(
        'Atenção',
        'Faça login para visualizar suas reservas.'
      );
      setCarregando(false);
      return;
    }

    const consulta = query(
      collection(db, 'reservas'),
      where('usuarioId', '==', usuario.uid)
    );

    const cancelarInscricao = onSnapshot(
      consulta,
      (snapshot) => {
        const lista = snapshot.docs.map((documento) => ({
          id: documento.id,
          ...documento.data(),
        }));

        lista.sort((a, b) => {
          const dataA = a.criadoEm?.toDate?.() || new Date(0);
          const dataB = b.criadoEm?.toDate?.() || new Date(0);
          return dataB - dataA;
        });

        setReservas(lista);
        setCarregando(false);
      },
      (erro) => {
        console.log('Erro ao buscar reservas:', erro);
        Alert.alert('Erro', 'Não foi possível carregar suas reservas.');
        setCarregando(false);
      }
    );

    return () => cancelarInscricao();
  }, []);

  function mostrarStatus(status) {
    switch (status) {
      case 'solicitada':
        return 'Aguardando análise';

      case 'fila':
        return 'Na fila de espera';

      case 'aprovada':
        return 'Aprovada - aguardando retirada';

      case 'emprestada':
        return 'Empréstimo ativo';

      case 'cancelada':
        return 'Cancelada';

      case 'concluida':
        return 'Livro devolvido';

      default:
        return 'Status desconhecido';
    }
  }

  function mostrarData(data) {
    if (!data) {
      return 'Data não disponível';
    }

    const dataConvertida = data.toDate
      ? data.toDate()
      : new Date(data);

    if (isNaN(dataConvertida.getTime())) {
      return 'Data não disponível';
    }

    return dataConvertida.toLocaleDateString('pt-BR');
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.conteudo}>
        <Text style={styles.titulo}>MINHAS RESERVAS</Text>

        <Text style={styles.subtitulo}>
          Acompanhe suas solicitações e empréstimos de livros.
        </Text>

        {carregando ? (
          <ActivityIndicator
            size="large"
            color="#145000"
          />
        ) : reservas.length === 0 ? (
          <Text style={styles.vazio}>
            Você ainda não possui reservas.
          </Text>
        ) : (
          reservas.map((reserva) => (
            <View key={reserva.id} style={styles.card}>
              <Text style={styles.nomeLivro}>
                {reserva.tituloLivro || 'Livro sem título'}
              </Text>

              <Text style={styles.informacao}>
                Status: {mostrarStatus(reserva.status)}
              </Text>

              <Text style={styles.informacao}>
                Solicitação: {mostrarData(reserva.criadoEm)}
              </Text>

              {(reserva.status === 'emprestada' ||
                reserva.status === 'concluida') && (
                <View style={styles.datas}>
                  <Text style={styles.informacao}>
                    Retirada: {mostrarData(reserva.dataEmprestimo)}
                  </Text>

                  <Text style={styles.informacao}>
                    Devolução prevista: {mostrarData(reserva.dataPrevistaDevolucao)}
                  </Text>
                </View>
              )}

              {reserva.status === 'concluida' && (
                <Text style={styles.informacao}>
                  Devolução realizada: {mostrarData(reserva.dataDevolucao)}
                </Text>
              )}

              {reserva.status === 'emprestada' && (
                <Text style={styles.aviso}>
                  Lembre-se de devolver o livro até a data prevista!
                </Text>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <MenuNavegacao
        navigation={navigation}
        route={route}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#9BC583',
  },

  conteudo: {
    padding: 20,
    paddingBottom: 30,
  },

  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#145000',
    textAlign: 'center',
    marginTop: 25,
    marginBottom: 10,
  },

  subtitulo: {
    fontSize: 16,
    color: '#24451B',
    textAlign: 'center',
    marginBottom: 25,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 3,
  },

  nomeLivro: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#145000',
    marginBottom: 10,
  },

  informacao: {
    fontSize: 15,
    color: '#333333',
    marginTop: 5,
  },

  datas: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#E8F0E3',
    borderRadius: 8,
  },

  aviso: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#9B2929',
    marginTop: 12,
  },

  vazio: {
    fontSize: 16,
    color: '#24451B',
    textAlign: 'center',
    marginTop: 30,
  },
});
