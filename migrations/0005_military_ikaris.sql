ALTER TABLE `order_documents` ADD `payment_id` text REFERENCES payments(id);--> statement-breakpoint
CREATE INDEX `order_documents_payment_idx` ON `order_documents` (`payment_id`);