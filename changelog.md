# v0.2.1
- Features:
    - Botão "Limpar Dia" ao lado de "Copiar Dia" na aba Diário (posicionados abaixo de todas as refeições) com popup de confirmação próprio do aplicativo para apagar todos os registros do dia selecionado
    - Exibição do nome da opção pré-programada nos registros de Água quando adicionados por ela, mantendo apenas a quantidade em ml quando inseridos manualmente

# v0.2
- Fixes:
    - Removido o nome "Copo de Água" na exibição dos registros de água no Diário, mantendo apenas as quantidades
- Features:
    - Nova seção "Medidas Corporais" na aba Ajustes com gráfico de evolução, seletor dropdown de medida (com "Peso" padrão em primeiro e demais ordenadas alfabeticamente, além de criação de novas medidas) e filtros de período (Último mês, Últimos 3 meses, Últimos 6 meses, Último ano, Todo o histórico e Personalizado)
    - Listagem dos registros filtrada pela medida e período selecionados, ordenada do dia mais recente para o mais antigo
    - Anexo de foto nos registros de medidas corporais, com indicador visual na listagem e visualização ao clicar no registro (com ampliação em tela cheia)

# v0.1.10
- Features:
    - Seletor próprio do aplicativo para a unidade de medida (g, ml, un) no cadastro/edição de alimentos
    - Opções pré-programadas de quantidades de água configuráveis na aba Ajustes e exibidas como atalhos no modal de registro de água
    - Botão "Copiar Dia" na aba Diário com calendário para copiar todas as refeições e alimentos de outro dia (com ontem pré-selecionado por padrão) para o dia atual

# v0.1.9
- Features:
    - Edição de alimentos, entradas rápidas e água já adicionados no Diário ao clicar sobre o item, permitindo alterar a refeição destino e a quantidade consumida com recálculo automático dos macros e totais
    - Botão de adicionar alimentos diretamente em cada refeição na tela Diário
    - Teclado numérico próprio do aplicativo para todos os inputs numéricos, evitando a abertura do teclado do sistema
    - Seletor próprio de refeição com opções pré-cadastradas (Desjejum, Lanche da Manhã, Almoço, Lanche da Tarde, Jantar, Ceia) e opção para digitar um nome personalizado, evitando a abertura do teclado do sistema

# v0.1.5
- Features:
    - Base de dados padrão ampliada para 300 alimentos, incluindo alguns industrializados
    - Implementada a leitura de barra de códigos, com conexão à API Open Food Facts
    - Botão de registro de alimentos e água trocado para um floating button

# v0.1.4
- Features:
    - Barra vermelha de sobreposição quando a meta diária for ultrapassada
    - Botão x em todos os inputs para limpar o campo
    - Na criação de alimento, mudança da porção para 1 quando selecionada a unidade de medida "unidade"
    - Na criação de alimento, mudança da porção para 100 quando selecionada a unidade de medida "gramas" ou "mililitros"
    - Populado a Base de Dados com os 200 alimentos mais consumidos no Brasil, utilizando sempre que possível os valores da TACO

# v0.1.2
- Fixes:
    - Excluídos os dias sem registro do cálculo da média semanal e mensal na aba Histórico
    - Total de calorias e macros sempre arredondado para 1 casa decimal
- Features:
    - Substituídos os popups nativos pelos da biblioteca SweetAlert2
    - Água sempre mostrada como primeira refeição
    - Mostrar kcal e macros total das Refeições
    - Autocomplete adicionado à seleção de Refeição na aba Diário
    - Cálculo automático da meta de kcal a partir das macros definidas na aba Ajustes > Metas Nutricionais
    - Opção de exportação unicamente do Catálogo, sem histórico do Diário
