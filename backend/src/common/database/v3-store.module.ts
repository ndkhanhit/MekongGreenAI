import { Global, Module } from '@nestjs/common';
import { V3StoreService } from './v3-store.service';

@Global()
@Module({
  providers: [V3StoreService],
  exports: [V3StoreService],
})
export class V3StoreModule {}
