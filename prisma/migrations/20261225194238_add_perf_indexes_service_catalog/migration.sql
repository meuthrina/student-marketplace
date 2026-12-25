-- CreateIndex
CREATE INDEX "service_packages_service_id_price_idr_idx" ON "service_packages"("service_id", "price_idr");

-- CreateIndex
CREATE INDEX "services_status_created_at_idx" ON "services"("status", "created_at");
