CREATE TABLE `admin_usuarios` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`nome` text NOT NULL,
	`senha_hash` text NOT NULL,
	`totp_segredo` text,
	`totp_ativo` integer DEFAULT false NOT NULL,
	`codigos_recuperacao` text DEFAULT '[]' NOT NULL,
	`perfil` text DEFAULT 'dono' NOT NULL,
	`tentativas_falhas` integer DEFAULT 0 NOT NULL,
	`bloqueado_ate` text,
	`criado_em` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_usuarios_email_unique` ON `admin_usuarios` (`email`);--> statement-breakpoint
CREATE TABLE `aparelhos_confiaveis` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`expira_em` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `admin_usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `aparelhos_confiaveis_token_hash_unique` ON `aparelhos_confiaveis` (`token_hash`);--> statement-breakpoint
CREATE TABLE `atividades` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`acao` text NOT NULL,
	`alvo` text NOT NULL,
	`detalhes` text,
	`criado_em` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `categorias` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`nome` text NOT NULL,
	`ordem` integer DEFAULT 0 NOT NULL,
	`foto_chave` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categorias_slug_unique` ON `categorias` (`slug`);--> statement-breakpoint
CREATE TABLE `config` (
	`chave` text PRIMARY KEY NOT NULL,
	`valor` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fotos` (
	`id` text PRIMARY KEY NOT NULL,
	`produto_id` text NOT NULL,
	`chave` text NOT NULL,
	`largura` integer NOT NULL,
	`altura` integer NOT NULL,
	`alt` text NOT NULL,
	`ordem` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`produto_id`) REFERENCES `produtos`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fotos_chave_unique` ON `fotos` (`chave`);--> statement-breakpoint
CREATE INDEX `fotos_produto_idx` ON `fotos` (`produto_id`);--> statement-breakpoint
CREATE TABLE `limites` (
	`chave` text PRIMARY KEY NOT NULL,
	`contagem` integer NOT NULL,
	`janela_inicio` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `produtos` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`nome` text NOT NULL,
	`categoria_id` text NOT NULL,
	`descricao` text DEFAULT '' NOT NULL,
	`material_banho` text DEFAULT '' NOT NULL,
	`medidas` text DEFAULT '' NOT NULL,
	`garantia` text DEFAULT '' NOT NULL,
	`custo_centavos` integer NOT NULL,
	`preco_centavos` integer NOT NULL,
	`promo_centavos` integer,
	`promo_inicio` text,
	`promo_fim` text,
	`destaque` integer DEFAULT false NOT NULL,
	`novo` integer DEFAULT false NOT NULL,
	`ativo` integer DEFAULT true NOT NULL,
	`ordem_destaque` integer,
	`peso_gramas` integer DEFAULT 50 NOT NULL,
	`embalagem` text DEFAULT 'P' NOT NULL,
	`codigo_fornecedor` text,
	`seo_titulo` text,
	`seo_descricao` text,
	`criado_em` text NOT NULL,
	`atualizado_em` text NOT NULL,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `produtos_slug_unique` ON `produtos` (`slug`);--> statement-breakpoint
CREATE INDEX `produtos_categoria_idx` ON `produtos` (`categoria_id`);--> statement-breakpoint
CREATE TABLE `sessoes` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`token_hash` text NOT NULL,
	`criada_em` text NOT NULL,
	`ultimo_uso_em` text NOT NULL,
	`expira_em` text NOT NULL,
	`ip` text,
	`agente` text,
	`segundo_fator_ok` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `admin_usuarios`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessoes_token_hash_unique` ON `sessoes` (`token_hash`);--> statement-breakpoint
CREATE TABLE `variacoes` (
	`id` text PRIMARY KEY NOT NULL,
	`produto_id` text NOT NULL,
	`nome` text NOT NULL,
	`sku` text NOT NULL,
	`estoque` integer DEFAULT 0 NOT NULL,
	`ordem` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`produto_id`) REFERENCES `produtos`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "variacoes_estoque_nao_negativo" CHECK("variacoes"."estoque" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `variacoes_sku_unique` ON `variacoes` (`sku`);--> statement-breakpoint
CREATE INDEX `variacoes_produto_idx` ON `variacoes` (`produto_id`);