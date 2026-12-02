import pool from "../config/db.js";
import { requirePositiveInt } from "../utils/validators.js";

// Get list product in Cart
export const getCartServices = async (userId) => {
    const safeUserId = requirePositiveInt(userId, 'userId');
    const query = `
        SELECT ci.id AS cart_item_id, ci.quantity,
               l.id AS listing_id, l.title, 
               COALESCE(
                   (SELECT o.offered_price 
                    FROM offers o 
                    WHERE o.listing_id = l.id 
                      AND o.buyer_id = ? 
                      AND o.status = 'accepted'
                      AND o.created_at >= NOW() - INTERVAL 24 HOUR
                    ORDER BY o.id DESC LIMIT 1),
                   l.selling_price
               ) AS selling_price,
               l.selling_price AS original_listing_price,
               (SELECT o.id 
                FROM offers o 
                WHERE o.listing_id = l.id 
                  AND o.buyer_id = ? 
                  AND o.status = 'accepted'
                  AND o.created_at >= NOW() - INTERVAL 24 HOUR
                ORDER BY o.id DESC LIMIT 1) AS accepted_offer_id,
               (SELECT o.status 
                FROM offers o 
                WHERE o.listing_id = l.id 
                  AND o.buyer_id = ? 
                ORDER BY o.id DESC LIMIT 1) AS latest_offer_status,
               (SELECT o.offered_price 
                FROM offers o 
                WHERE o.listing_id = l.id 
                  AND o.buyer_id = ? 
                ORDER BY o.id DESC LIMIT 1) AS latest_offered_price,
               l.condition_grade,
               li.image_url AS primary_image,
               u.name AS seller_name
        FROM cart_items ci
        JOIN listings l ON ci.listing_id = l.id  
        LEFT JOIN listing_images li ON l.id = li.listing_id AND li.is_primary = 1
        LEFT JOIN users u ON l.seller_id = u.id
        WHERE ci.user_id = ? AND l.status = 'active'
    `;
    
    const [items] = await pool.query(query, [safeUserId, safeUserId, safeUserId, safeUserId, safeUserId]);
    return items;            
}

// Add product into Cart
export const addToCartServices = async (userId, listing_id) => {
    const safeUserId = requirePositiveInt(userId, 'userId');
    const safeListingId = requirePositiveInt(listing_id, 'listing_id');

    const [listing] = await pool.query(
        `SELECT id, seller_id, status FROM listings WHERE id = ? AND status = ?`, 
        [safeListingId, 'active']
    );

    if (listing.length === 0) {
        throw { status: 404, message: "The product does not exist or is no longer available for sale." };
    }
    if (Number(listing[0].seller_id) === safeUserId) {
        throw { status: 400, message: "You cannot add products you have listed yourself to the shopping cart." };
    }

    const [existing] = await pool.query(
        `SELECT id, quantity FROM cart_items WHERE user_id = ? AND listing_id = ?`, 
        [safeUserId, safeListingId]
    );
         
    if (existing.length > 0) {
        throw { status: 400, message: "The product is already in the cart." };
    }

    await pool.query(
        `INSERT INTO cart_items (user_id, listing_id, quantity) VALUES (?, ?, 1)`, 
        [safeUserId, safeListingId]
    );

    return { message: "Product successfully added to cart." };
}

// Remove product from cart
export const removeCartItemServices = async (userId, cartItemId) => {
    const safeUserId = requirePositiveInt(userId, 'userId');
    const safeCartItemId = requirePositiveInt(cartItemId, 'cartItemId');

    const [result] = await pool.query(
        `DELETE FROM cart_items WHERE id = ? AND user_id = ?`, 
        [safeCartItemId, safeUserId]
    );

    if (result.affectedRows === 0) {
        throw { status: 404, message: "The product does not exist in your shopping cart." };
    }

    return { message: "Product removed from cart" };
}