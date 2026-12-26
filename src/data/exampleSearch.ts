import { Video } from "@/lib/research";

/* A saved search, shown until someone searches (or if live search is off). Real videos, checked December 2026. */
export const EXAMPLE_QUERY = "Transformers explained";

const ch = (list: string) =>
  list
    .trim()
    .split("\n")
    .map((l) => {
      const [, time, title] = l.trim().match(/^(\S+) (.+)$/)!;
      return { start: time.split(":").reduce((n, p) => n * 60 + +p, 0), title };
    });

export const EXAMPLE_VIDEOS: Video[] = [
  {
    id: "zxQyTK8quyY",
    title: "Transformer Neural Networks, ChatGPT's foundation, Clearly Explained!!!",
    channel: "StatQuest with Josh Starmer",
    published: "2023-07-23",
    duration: 2175,
    chapters: ch(`0:00 Awesome song and introduction
      1:26 Word Embedding
      7:30 Positional Encoding
      12:53 Self-Attention
      23:37 Encoder and Decoder defined
      23:53 Decoder Word Embedding
      25:08 Decoder Positional Encoding
      25:50 Transformers were designed for parallel computing
      27:13 Decoder Self-Attention
      27:59 Encoder-Decoder Attention
      31:19 Decoding numbers into words
      32:23 Decoding the second token
      34:13 Extra stuff you can add to a Transformer`),
  },
  {
    id: "ZXiruGOCn9s",
    title: "What are Transformers (Machine Learning Model)?",
    channel: "IBM Technology",
    published: "2022-03-11",
    duration: 351,
    chapters: [],
  },
  {
    id: "SZorAJ4I-sA",
    title: "Transformers, explained: Understand the model behind GPT, BERT, and T5",
    channel: "Google Cloud Tech",
    published: "2021-08-18",
    duration: 551,
    chapters: ch(`0:00 Intro
      0:51 What are transformers?
      3:18 How do transformers work?
      7:41 How are transformers used?
      8:35 Getting started with transformers`),
  },
  {
    id: "wjZofJX0v4M",
    title: "Transformers, the tech behind LLMs | Deep Learning Chapter 5",
    channel: "3Blue1Brown",
    published: "2024-04-01",
    chapters: ch(`0:00 Predict, sample, repeat
      3:03 Inside a transformer
      6:36 Chapter layout
      7:20 The premise of Deep Learning
      12:27 Word embeddings
      18:25 Embeddings beyond words
      20:22 Unembedding
      22:22 Softmax with temperature
      26:03 Up next`),
  },
  {
    id: "TQQlZhbC5ps",
    title: "Transformer Neural Networks - EXPLAINED! (Attention is all you need)",
    channel: "CodeEmporium",
    published: "2020-01-13",
    duration: 785,
    chapters: [],
  },
  {
    id: "eMlx5fFNoYc",
    title: "Attention in transformers, step-by-step | Deep Learning Chapter 6",
    channel: "3Blue1Brown",
    published: "2024-04-07",
    chapters: ch(`0:00 Recap on embeddings
      1:39 Motivating examples
      4:29 The attention pattern
      11:08 Masking
      12:42 Context size
      13:10 Values
      15:44 Counting parameters
      18:21 Cross-attention
      19:19 Multiple heads
      22:16 The output matrix
      23:19 Going deeper
      24:54 Ending`),
  },
  {
    id: "kCc8FmEb1nY",
    title: "Let's build GPT: from scratch, in code, spelled out.",
    channel: "Andrej Karpathy",
    published: "2023-01-17",
    chapters: ch(`0:00:00 intro: ChatGPT, Transformers, nanoGPT, Shakespeare
      0:07:52 reading and exploring the data
      0:09:28 tokenization, train/val split
      0:14:27 data loader: batches of chunks of data
      0:22:11 simplest baseline: bigram language model, loss, generation
      0:34:53 training the bigram model
      0:42:13 averaging past context with for loops
      0:47:11 the trick in self-attention: matrix multiply as weighted aggregation
      1:00:18 positional encoding
      1:02:00 the crux of the video: self-attention
      1:21:59 multi-headed self-attention
      1:24:25 feedforward layers of transformer block
      1:26:48 residual connections
      1:32:51 layernorm
      1:37:49 scaling up the model
      1:42:39 encoder vs. decoder vs. both Transformers
      1:48:53 back to ChatGPT, GPT-3, pretraining vs. finetuning, RLHF
      1:54:32 conclusions`),
  },
  {
    id: "iDulhoQ2pro",
    title: "Attention Is All You Need",
    channel: "Yannic Kilcher",
    published: "2017-11-28",
    chapters: [],
  },
];
