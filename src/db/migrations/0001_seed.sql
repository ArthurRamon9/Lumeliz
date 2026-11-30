INSERT INTO `categorias` (`id`, `slug`, `nome`, `ordem`) VALUES
  ('cat-brincos', 'brincos', 'Brincos', 1),
  ('cat-colares', 'colares', 'Colares', 2),
  ('cat-aneis', 'aneis', 'Anéis', 3),
  ('cat-pulseiras', 'pulseiras', 'Pulseiras', 4);
--> statement-breakpoint
INSERT INTO `config` (`chave`, `valor`) VALUES
  ('descontoPixPct', '5'),
  ('maxParcelasSemJuros', '3'),
  ('parcelaMinimaCentavos', '3000'),
  ('freteGratisAcimaCentavos', '29900'),
  ('whatsapp', '"5551995414246"'),
  ('taxas', '{"mpPixPct":0.99,"mpCartaoPct":4.98,"mlPct":13,"mlEnvioCentavos":650,"embalagemCentavos":300,"impostoPct":4}');
