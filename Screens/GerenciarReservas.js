
import React, { useState, useEffect } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';

import {
  collection,
  onSnapshot,
  doc,
  getDoc,
  runTransaction,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';

import { db, auth } from '../firebaseConfig';

import MenuNavegacao from '../Components/MenuNavegacao';

export default function GerenciarReservas({ navigation }) {
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [tipo, setTipo] = useState('');

  useEffect(() => {
    let cancelarInscricao = null;

    async function verificarAdministrador() {
      try {
        const usuario = auth.currentUser;

        if (!usuario) {
          Alert.alert('Atenção', 'Faça login novamente.');
          setCarregando(false);
          return;
        }

        const usuarioRef = doc(db, 'usuarios', usuario.uid);
        const usuarioSnap = await getDoc(usuarioRef);

        if (!usuarioSnap.exists()) {
          Alert.alert('Erro', 'Usuário não encontrado.');
          setCarregando(false);
          return;
        }

        const dados = usuarioSnap.data();

        if (!['adm', 'bibliotecario'].includes(dados.tipo)) {
          Alert.alert(
            'Acesso negado',
            'Somente administradores podem acessar esta tela.'
          );
          setCarregando(false);
          return;
        }

        setTipo('adm');

        cancelarInscricao = onSnapshot(
          collection(db, 'reservas'),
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
            console.log('Erro ao carregar reservas:', erro);
            Alert.alert('Erro', 'Não foi possível carregar as reservas.');
            setCarregando(false);
          }
        );

      } catch (erro) {
        console.log('Erro ao verificar administrador:', erro);
        Alert.alert('Erro', 'Não foi possível acessar as reservas.');
        setCarregando(false);
      }
    }

    verificarAdministrador();

    return () => {
      if (cancelarInscricao) {
        cancelarInscricao();
      }
    };
  }, []);

  // Aprovar ou cancelar uma reserva
  async function alterarStatus(reserva, novoStatus) {
    const mensagem = novoStatus === 'aprovada'
      ? 'Deseja aprovar esta reserva?'
      : 'Deseja cancelar esta reserva?';

    Alert.alert(
      'Confirmar ação',
      mensagem,
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              const reservaRef = doc(db, 'reservas', reserva.id);

              await runTransaction(db, async (transacao) => {
                const reservaSnap = await transacao.get(reservaRef);

                if (!reservaSnap.exists()) {
                  throw new Error('Reserva não encontrada.');
                }

                const dadosReserva = reservaSnap.data();

                const livroRef = doc(db, 'livros', dadosReserva.livroId);
                const livroSnap = await transacao.get(livroRef);

                if (!livroSnap.exists()) {
                  throw new Error('Livro não encontrado.');
                }

                const dadosLivro = livroSnap.data();

                let disponiveis =
                  typeof dadosLivro.quantidadeDisponivel === 'number'
                    ? dadosLivro.quantidadeDisponivel
                    : dadosLivro.disponivel ? 1 : 0;

                const total =
                  typeof dadosLivro.quantidadeTotal === 'number'
                    ? dadosLivro.quantidadeTotal
                    : 1;

                if (novoStatus === 'aprovada') {
                  if (dadosReserva.status !== 'solicitada') {
                    throw new Error(
                      'Esta solicitação não está aguardando aprovação.'
                    );
                  }

                  if (disponiveis <= 0) {
                    throw new Error(
                      'Não há exemplares disponíveis para aprovação.'
                    );
                  }

                  disponiveis = disponiveis - 1;

                  transacao.update(livroRef, {
                    quantidadeDisponivel: disponiveis,
                    disponivel: disponiveis > 0,
                  });

                } else if (novoStatus === 'cancelada') {
                  if (!['solicitada', 'aprovada'].includes(dadosReserva.status)) {
                    throw new Error('Esta reserva não pode ser cancelada.');
                  }

                  if (dadosReserva.status === 'aprovada') {
                    disponiveis = Math.min(disponiveis + 1, total);

                    transacao.update(livroRef, {
                      quantidadeDisponivel: disponiveis,
                      disponivel: disponiveis > 0,
                    });
                  }
                }

                transacao.update(reservaRef, {
                  status: novoStatus,
                });
              });

              Alert.alert(
                'Sucesso',
                novoStatus === 'aprovada'
                  ? 'Reserva aprovada e estoque atualizado!'
                  : 'Reserva cancelada!'
              );

            } catch (erro) {
              console.log('Erro ao atualizar reserva:', erro);

              Alert.alert(
                'Não foi possível concluir',
                erro.message || 'Ocorreu um erro ao atualizar a reserva.'
              );
            }
          },
        },
      ]
    );
  }

  // Registrar a retirada do livro
  function registrarRetirada(reserva) {
    Alert.alert(
      'Registrar retirada',
      'Confirma que o usuário retirou este livro na biblioteca?',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              const reservaRef = doc(db, 'reservas', reserva.id);

              const hoje = new Date();
              const dataDevolucao = new Date(hoje);
              dataDevolucao.setDate(dataDevolucao.getDate() + 14);

              await runTransaction(db, async (transacao) => {
                const reservaSnap = await transacao.get(reservaRef);

                if (!reservaSnap.exists()) {
                  throw new Error('Reserva não encontrada.');
                }

                const dadosReserva = reservaSnap.data();

                if (dadosReserva.status !== 'aprovada') {
                  throw new Error(
                    'Somente reservas aprovadas podem ter a retirada registrada.'
                  );
                }

                transacao.update(reservaRef, {
                  status: 'emprestada',
                  dataEmprestimo: serverTimestamp(),
                  dataPrevistaDevolucao: Timestamp.fromDate(dataDevolucao),
                });
              });

              Alert.alert(
                'Sucesso',
                'Retirada registrada! O prazo de devolução é de 14 dias.'
              );

            } catch (erro) {
              console.log('Erro ao registrar retirada:', erro);

              Alert.alert(
                'Erro',
                erro.message || 'Não foi possível registrar a retirada.'
              );
            }
          },
        },
      ]
    );
  }

  // Registrar a devolução e devolver o exemplar ao estoque
  function registrarDevolucao(reserva) {
    Alert.alert(
      'Registrar devolução',
      'Confirma que o livro foi devolvido à biblioteca?',
      [
        { text: 'Voltar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              const reservaRef = doc(db, 'reservas', reserva.id);

              await runTransaction(db, async (transacao) => {
                const reservaSnap = await transacao.get(reservaRef);

                if (!reservaSnap.exists()) {
                  throw new Error('Reserva não encontrada.');
                }

                const dadosReserva = reservaSnap.data();

                if (dadosReserva.status !== 'emprestada') {
                  throw new Error(
                    'Este livro não possui um empréstimo ativo.'
                  );
                }

                const livroRef = doc(db, 'livros', dadosReserva.livroId);
                const livroSnap = await transacao.get(livroRef);

                if (!livroSnap.exists()) {
                  throw new Error('Livro não encontrado.');
                }

                const dadosLivro = livroSnap.data();

                const total =
                  typeof dadosLivro.quantidadeTotal === 'number'
                    ? dadosLivro.quantidadeTotal
                    : 1;

                let disponiveis =
                  typeof dadosLivro.quantidadeDisponivel === 'number'
                    ? dadosLivro.quantidadeDisponivel
                    : dadosLivro.disponivel ? 1 : 0;

                disponiveis = Math.min(disponiveis + 1, total);

                transacao.update(livroRef, {
                  quantidadeDisponivel: disponiveis,
                  disponivel: disponiveis > 0,
                });

                transacao.update(reservaRef, {
                  status: 'concluida',
                  dataDevolucao: serverTimestamp(),
                });
              });

              Alert.alert(
                'Sucesso',
                'Devolução registrada e estoque atualizado!'
              );

            } catch (erro) {
              console.log('Erro ao registrar devolução:', erro);

              Alert.alert(
                'Erro',
                erro.message || 'Não foi possível registrar a devolução.'
              );
            }
          },
        },
      ]
    );
  }

  function nomeStatus(status) {
    const nomes = {
      solicitada: 'Aguardando análise',
      fila: 'Na fila de espera',
      aprovada: 'Aprovada - aguardando retirada',
      emprestada: 'Empréstimo ativo',
      cancelada: 'Cancelada',
      concluida: 'Devolvida',
    };

    return nomes[status] || status;
  }

  function formatarData(data) {
    if (!data) return 'Não registrada';

    const dataConvertida = data.toDate
      ? data.toDate()
      : new Date(data);

    if (isNaN(dataConvertida.getTime())) {
      return 'Não registrada';
    }

    return dataConvertida.toLocaleDateString('pt-BR');
  }

  return (
    <View style={styles.container}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo}>Gerenciar Reservas</Text>

        <MenuNavegacao
          navigation={navigation}
          tipo={tipo}
        />
      </View>

      <Text style={styles.subtitulo}>
        Consulte solicitações, registre retiradas e acompanhe devoluções.
      </Text>

      {carregando ? (
        <ActivityIndicator
          size="large"
          color="#145000"
          style={{ marginTop: 30 }}
        />
      ) : (
        <ScrollView contentContainerStyle={styles.lista}>
          {reservas.length === 0 ? (
            <Text style={styles.vazio}>
              Nenhuma solicitação de reserva encontrada.
            </Text>
          ) : (
            reservas.map((reserva) => (
              <View key={reserva.id} style={styles.card}>
                <Text style={styles.livro}>
                  {reserva.tituloLivro}
                </Text>

                <Text style={styles.info}>
                  Usuário: {reserva.nomeUsuario}
                </Text>

                <Text style={styles.info}>
                  Matrícula: {reserva.matricula}
                </Text>

                <Text style={styles.info}>
                  E-mail: {reserva.email}
                </Text>

                <Text style={styles.status}>
                  Status: {nomeStatus(reserva.status)}
                </Text>

                {reserva.status === 'emprestada' && (
                  <View style={styles.datas}>
                    <Text style={styles.info}>
                      Data da retirada: {formatarData(reserva.dataEmprestimo)}
                    </Text>

                    <Text style={styles.info}>
                      Devolução prevista: {formatarData(reserva.dataPrevistaDevolucao)}
                    </Text>
                  </View>
                )}

                {reserva.status === 'concluida' && (
                  <View style={styles.datas}>
                    <Text style={styles.info}>
                      Data da retirada: {formatarData(reserva.dataEmprestimo)}
                    </Text>

                    <Text style={styles.info}>
                      Devolução prevista: {formatarData(reserva.dataPrevistaDevolucao)}
                    </Text>

                    <Text style={styles.info}>
                      Data da devolução: {formatarData(reserva.dataDevolucao)}
                    </Text>
                  </View>
                )}

                {['solicitada', 'aprovada'].includes(reserva.status) && (
                  <View style={styles.botoes}>
                    {reserva.status === 'solicitada' && (
                      <TouchableOpacity
                        style={styles.botaoAprovar}
                        onPress={() => alterarStatus(reserva, 'aprovada')}
                      >
                        <Text style={styles.textoBotao}>
                          Aprovar
                        </Text>
                      </TouchableOpacity>
                    )}

                    {reserva.status === 'aprovada' && (
                      <TouchableOpacity
                        style={styles.botaoAprovar}
                        onPress={() => registrarRetirada(reserva)}
                      >
                        <Text style={styles.textoBotao}>
                          Registrar retirada
                        </Text>
                      </TouchableOpacity>
                    )}

                    <TouchableOpacity
                      style={styles.botaoCancelar}
                      onPress={() => alterarStatus(reserva, 'cancelada')}
                    >
                      <Text style={styles.textoBotao}>
                        Cancelar
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {reserva.status === 'emprestada' && (
                  <TouchableOpacity
                    style={styles.botaoDevolver}
                    onPress={() => registrarDevolucao(reserva)}
                  >
                    <Text style={styles.textoBotao}>
                      Registrar devolução
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#9BC583',
    padding: 18,
  },

  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 25,
  },

  titulo: {
    fontSize: 23,
    fontWeight: '900',
    color: '#145000',
    flex: 1,
  },

  subtitulo: {
    fontSize: 14,
    color: '#23451A',
    marginTop: 12,
    marginBottom: 20,
  },

  lista: {
    paddingBottom: 30,
  },

  card: {
    backgroundColor: '#F5F8F1',
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
  },

  livro: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#145000',
    marginBottom: 12,
  },

  info: {
    fontSize: 14,
    color: '#222',
    marginBottom: 6,
  },

  status: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#145000',
    marginTop: 8,
  },

  datas: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#E8F0E3',
    borderRadius: 8,
  },

  botoes: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15,
  },

  botaoAprovar: {
    flex: 1,
    backgroundColor: '#145000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  botaoCancelar: {
    flex: 1,
    backgroundColor: '#9B2929',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  botaoDevolver: {
    backgroundColor: '#145000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
  },

  textoBotao: {
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },

  vazio: {
    textAlign: 'center',
    color: '#23451A',
    fontSize: 16,
    marginTop: 30,
  },
});
