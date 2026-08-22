import { Request, Response } from 'express';
import { z } from 'zod';
import { supabaseService } from '../services/supabase';

const CreateProductSchema = z.object({
  productName: z.string({
    required_error: 'Product name is required',
  }).trim().min(1, 'Product name cannot be empty'),
  category: z.string({
    required_error: 'Category is required',
  }).trim().min(1, 'Category cannot be empty'),
  price: z.preprocess((val) => {
    if (typeof val === 'string') return parseFloat(val);
    return val;
  }, z.number({
    required_error: 'Price is required and must be a number',
    invalid_type_error: 'Price must be a number',
  }).min(0, 'Price must be greater than or equal to 0')),
  offer: z.string().trim().optional().nullable(),
  description: z.string().trim().optional().nullable(),
});

export class ProductController {
  public static async createProduct(req: Request, res: Response): Promise<void> {
    try {
      const validation = CreateProductSchema.safeParse(req.body);
      if (!validation.success) {
        res.status(400).json({
          error: 'Validation failed',
          details: validation.error.flatten().fieldErrors,
        });
        return;
      }

      const product = await supabaseService.createProduct(validation.data);
      res.status(201).json({
        success: true,
        data: product,
      });
    } catch (err: any) {
      console.error('Error in createProduct:', err);
      res.status(500).json({
        error: 'Failed to create product',
        message: err.message,
      });
    }
  }

  public static async getProducts(req: Request, res: Response): Promise<void> {
    try {
      const products = await supabaseService.getProducts();
      res.status(200).json({
        success: true,
        data: products,
      });
    } catch (err: any) {
      console.error('Error in getProducts:', err);
      res.status(500).json({
        error: 'Failed to fetch products',
        message: err.message,
      });
    }
  }

  public static async getProductById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        res.status(400).json({ error: 'Product ID is required' });
        return;
      }

      const product = await supabaseService.getProductById(id);
      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      const media = await supabaseService.getMediaByProductId(id);
      const activeJob = await supabaseService.getActiveJobForProduct(id);

      res.status(200).json({
        success: true,
        data: {
          ...product,
          media,
          activeJob,
        },
      });
    } catch (err: any) {
      console.error('Error in getProductById:', err);
      res.status(500).json({
        error: 'Failed to fetch product',
        message: err.message,
      });
    }
  }
}
