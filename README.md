# SPFE (Show Photo Foto Editor)

<p align="center">
  <img src="./docs/assets/banner_hero_1600x900.png" alt="Banner do Show Photo Foto Editor SPFE" width="100%" />
</p>

<p align="center">
  <a href="https://edvan.org/projetos/spfe/" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/Portfolio-edvan.org%2Fprojetos%2Fspfe-D500B2?style=flat-square" alt="Portfolio Edvan Pinheiro" /></a>
  <img src="https://img.shields.io/badge/Desktop-C%23%20.NET%204.7.2%20WinForms-550073?style=flat-square" alt="C# .NET 4.7.2 WinForms" />
  <img src="https://img.shields.io/badge/Web%20Studio-HTML5%20Canvas-0D0F10?style=flat-square" alt="Web Studio HTML5 Canvas" />
  <img src="https://img.shields.io/badge/Timeline-32%20Quadros-FF1493?style=flat-square" alt="Timeline 32 Quadros" />
</p>

Editor de imagens e criador de artes graficas desenvolvido originalmente em **C# .NET Framework 4.7.2 (Windows Forms)** por Edvan Pinheiro (2020), acompanhado de sua versao interativa **SPFE Web Studio** em `web/` para navegadores desktop e mobile.

---

## Capturas Reais do SPFE

| Tela Inicial (`Frm_Inicio`) | Editor Principal (`Form1` / Canvas) |
| :---: | :---: |
| <img src="./docs/prints/01_tela_inicial.png" alt="Tela inicial do SPFE com splash e mascote" width="100%" /> | <img src="./docs/prints/02_uso_real.png" alt="Editor principal do SPFE em uso com paleta circular" width="100%" /> |

| Estudio de Filtros (`FRM_Filtros`) e Timeline | Versao Responsiva (`390x844`) |
| :---: | :---: |
| <img src="./docs/prints/03_funcionalidades.png" alt="Estudio de filtros ColorMatrix, canais RGB e Timeline 32 quadros" width="100%" /> | <img src="./docs/prints/04_mobile.png" alt="SPFE Web Studio responsivo em mobile com Esfera 3D" width="100%" /> |

---

## Recursos Reais Implementados

- **Tela Inicial (`Frm_Inicio`):** splash tematico com icone de lente iridescente, mascote oficial e barra de progresso em roxo e magenta (`#550073` e `#FF1493`).
- **Assistente Novo Projeto (`Frm_Novo_Projeto`):** 9 predefinicoes de dimensao (`Cinema`, `Miniatura`, `Icone`, `16 x 9`, `21 x 9`, `3 x 4`, `4K`, `3GP`, `Comum`), controle de transparencia Alpha (`0` a `255`), preview proporcional e importacao de arquivos de imagem.
- **Editor Principal (`Form1` / `Frm_Principal`):** janela escura borderless com dock lateral de desenho, 5 pontas/estilos de pincel, tamanho regulavel, mini-preview flutuante (`PnlPreverCanvas`), conta-gotas por leitura de pixel, 3 paletas visuais clicaveis (`Normal`, `Circular`, `Redondo quadrado`), sliders `A / R / G / B`, esfera 3D de texturas (`3DT`) e exportacao em PNG/ICO/JPEG/GIF.
- **Estudio de Filtros e Timeline (`FRM_Filtros`):**
  - **Matrizes `ColorMatrix 5x5`:** pre-visualizacoes em tempo real (`Sem Filtros`, `Preto e Branco` Rec.601, `Luz Timida`, `Azulao`, `Filtro do Louco`, `Luz Nervozinha`, `Tons Diferenciados`) mais ajuste dinamico de ganho Vermelho/Verde/Azul.
  - **Efeitos Pixel a Pixel:** `Inverter` (negativo), `Sepia`, `Espelho 2x`, gerador `Chuvisco` e separacao em 3 canais independentes (`ImgRR`, `ImgGG`, `ImgBB`).
  - **Timeline de Animacao:** faixa de 32 quadros (`#1` a `#32`) com captura de frames e controles `Play` / `Parar`.
- **SPFE Web Studio (`web/`):** implementacao HTML5 Canvas (`willReadFrequently: true`) portando diretamente a identidade visual roxa/magenta (`#550073` / `#D500B2`), os assets originais de `Resources/` e o fluxo completo de splash, desenho, paletas clicaveis, esfera 3D, filtros e timeline no navegador sem dependencias externas.

---

## Correcoes Realizadas no Codigo C#

- Remocao de todas as referencias de filtro e extensao da marca antiga por `Arquivos SPFE (*.spfe)`.
- Correcao de vazamentos de handles GDI+ (`Graphics`, `Pen`, `Font`, `Bitmap`, `Region`) dentro dos timers de alta frequencia (`Verificar_Tick`, `VerCor_Tick`, `Carregamento_Tick`, `Velocidade_Tick`, `TT_Tick`).
- Correcao de `Img3DT_DragDrop` para aceitar arrastar 1 unica imagem (`filenames.Length >= 1`).
- Correcao da matriz `PeB()` (`[4,4] = 1f`), protecao contra `IMG == null` em `BtnFiltros_Click` e `BtnAplicarFX_Click`, validacao de extensoes em caixa insensivel via `Path.GetExtension` e correcao de rotulos na interface.

---

## Como Executar

### 1. Versao Web Studio (Windows, Linux e Mobile)

Na raiz do repositorio clonado:

```bash
git clone https://github.com/Edvan-Pinheiro/SPFE.git
cd SPFE
python3 -m http.server 8000
```

Acesse `http://localhost:8000/web/` no navegador.

### 2. Aplicacao Desktop C# (.NET Framework 4.7.2 no Windows)

Abra `Show Photo Foto Editor.sln` no Visual Studio (ou execute `bin/Debug/Show Photo Foto Editor.exe` em ambiente Windows com .NET Framework 4.7.2).

---

## Estrutura do Repositorio

| Caminho | Descricao |
| :--- | :--- |
| `Frm_Inicio.cs`, `Form1.cs`, `Frm_Novo_Projeto.cs`, `FRM_Filtros.cs`, `Frm_MSG.cs`, `Ferramentas.cs` | Formularios e logica C# Windows Forms |
| `Resources/` | Assets visuais originais (lente prismatica, splash art, paletas cromaticas, esfera 3D, icones de pinceis) |
| `web/` | SPFE Web Studio responsivo em HTML5 Canvas, CSS e JavaScript puro |
| `docs/assets/` e `docs/prints/` | Materiais visuais oficiais e capturas reais da interface |

---

## Pagina Oficial no Portfolio

- **Detalhes e demonstracao no portfolio:** [https://edvan.org/projetos/spfe/](https://edvan.org/projetos/spfe/)

---

Desenvolvido por **[Edvan Pinheiro](https://edvan.org)** · [contato@edvan.org](mailto:contato@edvan.org)
