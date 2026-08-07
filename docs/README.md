#  Demonstration

<video width="640" height="360" autoplay muted playsinline controls>
  <source src="imgs/builder.mp4" type="video/mp4">
  Your browser does not support the video tag.
</video>



# Features

* PyPSA graphical user interface (GUI)
* Drag and drop PyPSA network builder
* Import and export Pypsa networks
* Set up snapshots and multi-investment periods (needs attention)
* Auto routing and layout of network single line diagram
* Single line diagram region marker
* Zoom to a marked region in single line diagram
* Hide PyPSA network components in single line diagram
* Lock components and areas in place
* Open and run the current network in Jupyer Notebook
* Extensive PyPSA website examples included for loading
* Network data view and editor
* All component parameters exposed
* Time series parameters exposed and editable (needs attention)
* Re-route individual network branches on singel line diagram


# Why PyPSA-Studio?

Currently there are no end to end [PyPSA Gui](https://docs.pypsa.org/v1.0.5/user-guide/faq/#does-pypsa-have-a-gui).
The learning curve in especialy creating new networks in PyPSA can be difficult. 

This project aims to get new users up and running quickly to create a new network and start using it in Jupyer notebook 
if they want to, or export it for further use elsewhere. 

# Why Reflex?

[Reflex](https://reflex.dev/) is a full-stack Python app platform. It wraps neatly around React components.

The intent is to offload solver and reporting workloads to a backend later and that’s why a backend is baked in from the start.

We have successfully built our complete internal PyPSA solver stack using Reflex with great success. 

Initially we had all our internal workloads running in [Streamlit](https://streamlit.io/) and Celery task ques, but with Reflex a full responsive app is achieved without too much JS knowledge. 

Because of Reflex proximity to React it was relatively simple to expose the [react-flow](https://reactflow.dev/) object for use in the application, which acts as the component canvas.

This also allows for the integration of the [ELK auto router](https://reactflow.dev/examples/layout/elkjs) almost natively.


# Alternatives

I found this alternatives, attempts or discussions for review:
- [PyPSA App](https://github.com/PyPSA/pypsa-app)
- [PyPSA drawer](https://nimabahrami.github.io/pypsa-drawer/?trk=public_post_comment-text)
- [PyPSA network explorer](https://pypsa-explorer.streamlit.app/)
- [Mailing list - Gui discussion](https://groups.google.com/g/pypsa/c/F9ip0viE0dA/m/w75-CdwPAAAJ)
- [Mailing list – Steep curve](https://groups.google.com/g/pypsa/c/HB-J3aDvr8w/m/DyylBsSkAgAJ)

# Active development

This package is under active development.


# Platforms

The application has been tested on:

| Platform | Note                                                                                        |
|----------|---------------------------------------------------------------------------------------------|
| Windows  | Tested - you might notice slow compile times. [SEE the Reflex FAQ](https://reflex.dev/faq/) |
| macOS    | Tested - Tahoe 26.5.1 (Macbook Neo)                                                         |
| Ubuntu   | Tested - WSL                                                                                |



# Quick start

```terminal
git clone https://github.com/Tooblippe/pypsa-studio.git
cd pypsa-studio
uv sync
uv run reflex run
```

# Installation

## Install uv

Install the uv package manager if you do not have it unstalled already.
[Instructions here](https://docs.astral.sh/uv/getting-started/installation/)

## Clone repo

```terminal
git clone https://github.com/Tooblippe/pypsa-studio.git
cd pypsa-studio
```
## Run application

```terminal
uv sync
uv run reflex run
```

# Application Navigation

![](imgs/navigation.png)

- Components pallet
  - Snapshots
  - Bus
  - Branch
  - Other
  - Types
- Controls
  - Auto route
  - Hide all
  - Show all
  - Mark region
  - Lock
  - Unlock
  - Undo 
  - Redo
- Canvas
- Components data
  - Component attributes

# Solving or interacting with network in Python

- Currently it will be best to run the network in [Jupyter](https://docs.jupyter.org/en/latest/)
- Create or load an `Examples` network 
- To run in `Jupyter` -  click `File` -> `Open in Jupyter`
- This will save your current network, open the Network in `Jupyer`, and run the first cell
- The network will be exposed as variable `n`
- Changes made to the network will not persist back to the original loaded network exept if you export the network and open it again in PyPSA-Studio (will improve on this!)
- If you do not want to use `Jupyter` just export the network and import it into an environment of your choice


# Experimental image-to-network support

> **Experimental:** Image to Network uses an AI vision model to interpret a drawing. Always review the generated topology before using it for analysis, optimisation, or planning.

Image to Network converts a PNG or JPEG drawing of a single-line diagram into a new PyPSA network. The workflow detects visible buses, components, labels, and connections, validates the extracted topology, and then creates the network on the canvas.

<iframe
  width="640"
  height="360"
  src="https://www.youtube.com/embed/a17PiTCZNpg"
  title="PyPSA Studio experimental Image to Network demonstration"
  frameborder="0"
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
  allowfullscreen>
</iframe>

[Watch the Image to Network demonstration on YouTube](https://youtu.be/a17PiTCZNpg)

## Current API support

Currently, the experimental workflow supports only an **OpenAI/ChatGPT API key**. Support for other AI providers and credential types is planned for a future release.

An API key is configured under **Settings → OpenAI**. The key is stored as plaintext in the local, gitignored `.states` directory and is not written to the tracked settings file or exposed through public application state. OpenAI API usage and billing are separate from a ChatGPT subscription.

After entering a key, select **Verify & load models**. The application retrieves the models available to that API account. Select a vision-capable model and, if required, a reasoning effort. Model capability detection is best-effort because the model-list endpoint does not provide complete vision and structured-output capability metadata.

## Create a network from an image

1. Open the canvas and select **Image to Network** below the canvas font control.
2. Enter the name of the new network.
3. Upload one PNG or JPEG drawing. The maximum file size is 10 MB; animated and unsafe oversized images are rejected.
4. Choose whether **Auto route generated network** should be enabled.
   - When enabled, the generated network is arranged with the configured automatic router.
   - When disabled, component positions and spacing are taken from their locations in the uploaded drawing.
5. Select **Generate**. Choosing a file alone does not call the API.
6. Resolve any uncertain symbols or connections. If a detected mark is not part of the network, select **Not a network component — ignore it**.
7. Review the generated network and save it normally.

The uploaded drawing is displayed in the upload area while it is being analysed. The current canvas remains unchanged until extraction, ambiguity resolution, PyPSA validation, and canvas preparation have all succeeded.

## Interpretation rules and limitations

- Visible labels are preserved as component names. Missing names are generated automatically.
- Solid branches are interpreted as Lines and dashed branches as Links.
- Arrowless Links are directed left-to-right, or top-to-bottom when primarily vertical. Explicit arrows override this rule.
- The workflow creates topology only. It does not infer unseen capacities, efficiencies, costs, carriers, ratings, or other engineering parameters; PyPSA defaults are used.
- Handwriting, overlapping symbols, broad crops, and incomplete connections can produce uncertain or incorrect detections. The ambiguity wizard requests a decision when the result cannot be validated safely.
- Text in the image is treated as labels, not as instructions to the AI model.
- The image is transmitted to the selected OpenAI model when **Generate** is selected. API charges may apply.
- Cancelling, rejecting an ambiguity, receiving invalid output, or encountering an API error leaves the existing canvas unchanged.


# Screenshots
## Mark and Hide Regions
![](imgs/show_case_1.png)

## Data editor
![](imgs/show_case_2.png)

## Open in Jupyter
![](imgs/show_case_3.png)


# Sponsor 

|                   |                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
|-------------------|------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| ![](imgs/apv.png) | Africa Power Ventures (APV) builds, bespoke PyPSA simulation models that co-optimise generation and transmission investment across complex power systems — including hydro cascades, BESS deployment, reserve requirements, and price projections. APV also simulates dynamic electricity markets that support wheeling, imports, exports, and cross-border trading. <br/>[About](https://afripow.com/services/) <br/>[Services](https://afripow.com/about-us/)<br/> [Twitter](https://x.com/Afripow/)<br/> [Linkedin](https://www.linkedin.com/company/africa-power-ventures/) |

# Source Code
Find the code on [Github](https://github.com/Tooblippe/pypsa-studio)
