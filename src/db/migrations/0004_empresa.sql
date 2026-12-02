INSERT INTO `config` (`chave`, `valor`) VALUES
  ('cnpj', '"70.416.987/0001-05"'),
  ('razaoSocial', '"Lumeliz Comércio de Semijoias Ltda"')
ON CONFLICT(`chave`) DO UPDATE SET `valor` = excluded.`valor`;
