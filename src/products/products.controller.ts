import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductsService } from './products.service';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  async create(@Body() dto: CreateProductDto) {
    return this.productsService.createProductAndSubscription(dto);
  }

  @Get()
  async findAll() {
    return this.productsService.getProducts();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const product = await this.productsService.getProductById(id);
    const latestPrice = await this.productsService.getLatestPriceForProduct(id);
    return { product, latestPrice };
  }

  @Get(':id/history')
  async getHistory(@Param('id') id: string) {
    return this.productsService.getPriceHistory(id);
  }
}
