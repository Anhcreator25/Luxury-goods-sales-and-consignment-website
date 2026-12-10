import pool from '../config/db.js';
import {
    escapeLikePattern,
    requireEnum,
    requirePositiveInt,
    requireString
} from '../utils/validators.js';

const VALID_CONDITIONS = ['UNWORN', 'VERY_GOOD', 'GOOD', 'FAIR'];
const VALID_LISTING_STATUSES = ['all', 'active', 'pending', 'sold', 'rejected'];

// Helper: Validate image URLs array
const validateImageUrls = (images) => {
    if (!Array.isArray(images)) {
        throw { status: 400, message: 'Invalid images: expected an array of URLs.' };
    }
    return images.map((url, idx) => {
        const cleanUrl = requireString(url, `images[${idx}]`, { maxLength: 2048 });
        if (!/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('/')) {
            throw { status: 400, message: `Invalid image URL at index ${idx}.` };
        }
        return cleanUrl;
    });
};

// Helper: Convert string into standard URL slug (e.g., "Patek Philippe" -> "patek-philippe")
const generateSlug = (text) => {
    return text
        .toString()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-');
};

// Helper: Find brand ID by name/slug or automatically insert a new brand into database with slug
export const findOrCreateBrand = async (brandName, preferredBrandId = null) => {
    console.log('[DEBUG findOrCreateBrand] input:', { brandName, preferredBrandId });
    if (brandName && typeof brandName === 'string' && brandName.trim() !== '') {
        const cleanName = brandName.trim();
        const brandSlug = generateSlug(cleanName);

        try {
            // 1. Check if brand exists by case-insensitive name or slug
            const [existing] = await pool.query(
                'SELECT id, name FROM brands WHERE LOWER(TRIM(name)) = LOWER(?) OR slug = ? LIMIT 1',
                [cleanName, brandSlug]
            );

            if (existing.length > 0) {
                console.log('[DEBUG findOrCreateBrand] Found existing brand:', existing[0]);
                return existing[0].id;
            }

            // 2. Insert new brand with both name and slug
            console.log('[DEBUG findOrCreateBrand] Inserting new brand:', { cleanName, brandSlug });
            const [insertResult] = await pool.query(
                'INSERT INTO brands (name, slug, created_at) VALUES (?, ?, NOW())',
                [cleanName, brandSlug]
            );
            console.log('[DEBUG findOrCreateBrand] Insert success, insertId:', insertResult.insertId);
            return insertResult.insertId;
        } catch (err) {
            console.error('[DEBUG findOrCreateBrand] Error during find/insert:', err.message);
            const [fallback] = await pool.query(
                'SELECT id FROM brands WHERE LOWER(TRIM(name)) = LOWER(?) OR slug = ? LIMIT 1',
                [cleanName, brandSlug]
            );
            if (fallback.length > 0) return fallback[0].id;
        }
    }

    // Fallback to numeric preferredBrandId if valid
    if (preferredBrandId !== null && preferredBrandId !== undefined && preferredBrandId !== '') {
        const safeBrandId = requirePositiveInt(preferredBrandId, 'brand_id');
        const [checkId] = await pool.query('SELECT id FROM brands WHERE id = ?', [safeBrandId]);
        if (checkId.length > 0) {
            return checkId[0].id;
        }
    }

    return null;
};

// Get all brands for dropdown selector
export const getAllBrandsService = async () => {
    const [rows] = await pool.query('SELECT id, name, slug FROM brands ORDER BY name ASC');
    return rows;
};

// Creating and post production
export const createListingService = async(sellerId, data)=>{
    const safeSellerId = requirePositiveInt(sellerId, 'sellerId');
    const {
        category_id,
        title,
        brand_id,
        brand,
        condition_grade,
        original_price,
        selling_price,
        images,
        description,
    } = data || {};

    if(!title || !selling_price || !category_id){
        throw { status: 400, message: 'Please fill in the title, selling price, and product category.' }
    }

    const safeCategoryId = requirePositiveInt(category_id, 'category_id');
    const safeTitle = requireString(title, 'title', { maxLength: 255 });
    const safeCondition = condition_grade !== undefined && condition_grade !== ''
        ? requireEnum(condition_grade, VALID_CONDITIONS, 'condition_grade')
        : 'UNWORN';

    const numSellingPrice = Number(selling_price);
    if (!Number.isFinite(numSellingPrice) || numSellingPrice <= 0) {
        throw { status: 400, message: 'Invalid selling_price: must be a positive number.' };
    }

    let numOriginalPrice = null;
    if (original_price !== undefined && original_price !== null && original_price !== '') {
        numOriginalPrice = Number(original_price);
        if (!Number.isFinite(numOriginalPrice) || numOriginalPrice <= 0) {
            throw { status: 400, message: 'Invalid original_price: must be a positive number.' };
        }
    }

    const safeDescription = (description !== undefined && description !== null && description !== '')
        ? requireString(description, 'description', { allowEmpty: true, maxLength: 5000 })
        : null;

    const safeImages = images !== undefined ? validateImageUrls(images) : [];

    // Automatically find or create brand dynamically
    const resolvedBrandId = await findOrCreateBrand(brand, brand_id);

    const query = `
        INSERT INTO listings (seller_id, category_id, title, brand_id, condition_grade, original_price, selling_price, description, status, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())
    `;
    
    const [result] = await pool.query(query, [
        safeSellerId,
        safeCategoryId,
        safeTitle,
        resolvedBrandId || null,
        safeCondition,
        numOriginalPrice,
        numSellingPrice,
        safeDescription,
    ]);

    const newListingId = result.insertId;
    if(safeImages.length > 0){
        const imageValues = safeImages.map((url, index) => [
            newListingId,
            url,
            index === 0 ? 1 : 0
        ]);
        
        const imageQuery = `INSERT INTO listing_images (listing_id, image_url, is_primary) VALUES ?`;
        await pool.query(imageQuery, [imageValues]);                    
    }

    return {
        id: newListingId,
        seller_id: safeSellerId,
        ...data,
        brand_id: resolvedBrandId,
        status: 'pending',
        created_at: new Date()
    };
}

// Get production list include : Support finding, filter list, price, status and pagination
export const getListingServices = async (queryParams) => {
    let { title, brand, category_id, seller_id, status, page, limit } = queryParams || {};
   
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const offset = (safePage - 1) * safeLimit;

    let baseQuery = `
        SELECT listings.*, brands.name AS brand_name, categories.name AS category_name, listing_images.image_url AS primary_image,
               users.name AS seller_name, users.email AS seller_email
        FROM listings 
        LEFT JOIN brands ON listings.brand_id = brands.id
        LEFT JOIN categories ON listings.category_id = categories.id
        LEFT JOIN listing_images ON listings.id = listing_images.listing_id AND listing_images.is_primary = 1 
        LEFT JOIN users ON listings.seller_id = users.id
        WHERE 1=1
    `;

    let countQuery = `
        SELECT COUNT(*) AS total 
        FROM listings 
        LEFT JOIN brands ON listings.brand_id = brands.id
        LEFT JOIN categories ON listings.category_id = categories.id
        WHERE 1=1
    `;
    
    const queryParamsValues = [];
    const countParamsValues = [];

    // Filter by status: if status is explicitly 'all', do not filter by status. Otherwise default to 'active' or given status
    const targetStatus = (status !== undefined && status !== '')
        ? requireEnum(status, VALID_LISTING_STATUSES, 'status')
        : 'active';

    if (targetStatus !== 'all') {
        baseQuery += ` AND listings.status = ?`;
        countQuery += ` AND listings.status = ?`;
        queryParamsValues.push(targetStatus);
        countParamsValues.push(targetStatus);
    }

    // Filter by seller_id
    if (seller_id !== undefined && seller_id !== '') {
        const safeSellerId = requirePositiveInt(seller_id, 'seller_id');
        baseQuery += ` AND listings.seller_id = ?`;
        countQuery += ` AND listings.seller_id = ?`;
        queryParamsValues.push(safeSellerId);
        countParamsValues.push(safeSellerId);
    }

    // Filter by name 
    if (title !== undefined && title !== '') {
        const safeTitle = requireString(title, 'title', { allowEmpty: true, maxLength: 200 });
        if (safeTitle !== '') {
            baseQuery += ` AND listings.title LIKE ?`;
            countQuery += ` AND listings.title LIKE ?`;
            const titleKeyword = `%${escapeLikePattern(safeTitle)}%`;
            queryParamsValues.push(titleKeyword);
            countParamsValues.push(titleKeyword);
        }
    }

    // Filter by brand
    if (brand !== undefined && brand !== '') {
        const safeBrand = requireString(brand, 'brand', { allowEmpty: true, maxLength: 100 });
        if (safeBrand !== '') {
            baseQuery += ` AND brands.name LIKE ?`;
            countQuery += ` AND brands.name LIKE ?`;
            const brandkeyword = `%${escapeLikePattern(safeBrand)}%`;
            queryParamsValues.push(brandkeyword);
            countParamsValues.push(brandkeyword);
        }
    }

    // Filter by category
    if (category_id !== undefined && category_id !== '') {
        const safeCategoryId = requirePositiveInt(category_id, 'category_id');
        baseQuery += ` AND listings.category_id = ?`;
        countQuery += ` AND listings.category_id = ?`;
        queryParamsValues.push(safeCategoryId);
        countParamsValues.push(safeCategoryId);
    }

    // Sort info and pagination 
    baseQuery += ` ORDER BY listings.created_at DESC LIMIT ? OFFSET ?`;
    queryParamsValues.push(safeLimit, offset);

    const [listings] = await pool.query(baseQuery, queryParamsValues);
    const [countResult] = await pool.query(countQuery, countParamsValues);

    const totalItems = countResult[0].total;
    const totalPages = Math.ceil(totalItems / safeLimit);

    return {
        data: listings,
        pagination: {
            totalItems,
            totalPages,
            currentPage: safePage,
            limit: safeLimit
        }
    };
}

// Get a detail production by ID with security check
export const getListingByIdServices = async(id, requester = null) => {
    const safeId = requirePositiveInt(id, 'listing id');
    const query = `
        SELECT listings.*, brands.name AS brand_name, categories.name AS category_name,
               users.name AS seller_name
        FROM listings 
        LEFT JOIN brands ON listings.brand_id = brands.id 
        LEFT JOIN categories ON listings.category_id = categories.id 
        LEFT JOIN users ON listings.seller_id = users.id
        WHERE listings.id = ?
    `;

    const [row] = await pool.query(query, [safeId]);

    if(row.length === 0){
        throw { status: 404, message: "listings not found" };
    }
    
    const listing = row[0];

    // Check if requester has an accepted offer for this product (valid within 24h)
    if (requester && requester.id) {
        try {
            const [acceptedOffer] = await pool.query(
                `SELECT id, offered_price, created_at 
                 FROM offers 
                 WHERE listing_id = ? 
                   AND buyer_id = ? 
                   AND status = 'accepted'
                   AND created_at >= NOW() - INTERVAL 24 HOUR
                 ORDER BY id DESC LIMIT 1`,
                [id, requester.id]
            );
            if (acceptedOffer.length > 0) {
                listing.has_accepted_offer = true;
                listing.accepted_offer_price = acceptedOffer[0].offered_price;
                listing.accepted_offer_created_at = acceptedOffer[0].created_at;
                listing.original_price = listing.selling_price;
                listing.selling_price = acceptedOffer[0].offered_price;
            }
        } catch (e) {
            // ignore
        }
    }

    // Security check: if listing is not active, only its seller or an admin can view it
    if (listing.status !== 'active') {
        const isOwner = requester && Number(requester.id) === Number(listing.seller_id);
        const isAdmin = requester && requester.role === 'admin';

        if (!isOwner && !isAdmin) {
            throw { status: 404, message: "listings not found" };
        }
    }

    // For admin requests only: attach seller contact details (phone & email)
    if (requester && requester.role === 'admin') {
        const [sellerInfo] = await pool.query(
            `SELECT email, phone FROM users WHERE id = ?`,
            [listing.seller_id]
        );
        if (sellerInfo.length > 0) {
            listing.seller_email = sellerInfo[0].email;
            listing.seller_phone = sellerInfo[0].phone;
        }
    }

    const [images] = await pool.query(`SELECT id, image_url, is_primary FROM listing_images WHERE listing_id = ?`, [id]);
    listing.images = images;

    // Attach Seller Reputation Stats (Completed orders count & joined year)
    try {
        const [salesStats] = await pool.query(
            `SELECT COUNT(DISTINCT o.id) AS completed_sales 
             FROM orders o
             JOIN order_items oi ON o.id = oi.order_id
             JOIN listings l ON oi.listing_id = l.id
             WHERE l.seller_id = ? AND (o.order_status = 'paid' OR o.payment_status = 'paid' OR o.order_status = 'completed')`,
            [listing.seller_id]
        );
        listing.seller_completed_sales = salesStats[0]?.completed_sales || 0;

        const [sellerUser] = await pool.query(
            `SELECT created_at FROM users WHERE id = ?`,
            [listing.seller_id]
        );
        listing.seller_joined = sellerUser[0]?.created_at || null;
    } catch (e) {
        listing.seller_completed_sales = 0;
    }
         
    return listing;
}

// Update product (when user edit product => update status -> pending to admin check)
export const updateListingServices = async (id, data, requester = null) => {
    const safeId = requirePositiveInt(id, 'listing id');
    const { title, condition_grade, original_price, selling_price, images, description, brand, brand_id, category_id } = data || {};
    
    const [existing] = await pool.query('SELECT * FROM listings WHERE id = ?', [safeId]);
    
    if (existing.length === 0) {
        throw { status: 404, message: 'Listing not found' };
    }

    const currentListing = existing[0];

    // Ownership check: only the listing owner or an admin may update
    if (requester && requester.role !== 'admin' && Number(currentListing.seller_id) !== Number(requester.id)) {
        throw { status: 403, message: 'You do not have permission to update this listing.' };
    }

    // If a field is not submitted (undefined), retain the previous value.
    const updatedTitle = title !== undefined ? requireString(title, 'title', { maxLength: 255 }) : currentListing.title;
    const updatedCondition = condition_grade !== undefined
        ? requireEnum(condition_grade, VALID_CONDITIONS, 'condition_grade')
        : currentListing.condition_grade;

    let updatedOriginalPrice = currentListing.original_price;
    if (original_price !== undefined) {
        if (original_price === null || original_price === '') {
            updatedOriginalPrice = null;
        } else {
            const num = Number(original_price);
            if (!Number.isFinite(num) || num <= 0) {
                throw { status: 400, message: 'Invalid original_price: must be a positive number.' };
            }
            updatedOriginalPrice = num;
        }
    }

    let updatedSellingPrice = currentListing.selling_price;
    if (selling_price !== undefined) {
        const num = Number(selling_price);
        if (!Number.isFinite(num) || num <= 0) {
            throw { status: 400, message: 'Invalid selling_price: must be a positive number.' };
        }
        updatedSellingPrice = num;
    }

    const updatedDescription = description !== undefined
        ? (description === null || description === '' ? null : requireString(description, 'description', { allowEmpty: true, maxLength: 5000 }))
        : currentListing.description;

    let updatedBrandId = currentListing.brand_id;
    if (brand !== undefined || brand_id !== undefined) {
        updatedBrandId = await findOrCreateBrand(brand, brand_id !== undefined ? brand_id : currentListing.brand_id);
    }

    const updatedCategoryId = category_id !== undefined
        ? requirePositiveInt(category_id, 'category_id')
        : currentListing.category_id;
    
    const query = `
        UPDATE listings 
        SET title = ?, brand_id = ?, category_id = ?, condition_grade = ?, original_price = ?, selling_price = ?, description = ?, status = 'pending' 
        WHERE id = ?
    `;
    
    await pool.query(query, [
        updatedTitle,
        updatedBrandId,
        updatedCategoryId,
        updatedCondition, 
        updatedOriginalPrice, 
        updatedSellingPrice, 
        updatedDescription, 
        safeId
    ]);

    
    if (images !== undefined) {
        const safeImages = validateImageUrls(images);
        await pool.query('DELETE FROM listing_images WHERE listing_id = ?', [safeId]);
        if (safeImages.length > 0) {
            const imageValues = safeImages.map((url, index) => [
                safeId,
                url,
                index === 0 ? 1 : 0
            ]);
            await pool.query('INSERT INTO listing_images (listing_id, image_url, is_primary) VALUES ?', [imageValues]);
        }
    }
    // Return the result after the update, including the list of images, brand_name, and category_name
    const [updateRow] = await pool.query(`
        SELECT listings.*, brands.name AS brand_name, categories.name AS category_name
        FROM listings 
        LEFT JOIN brands ON listings.brand_id = brands.id
        LEFT JOIN categories ON listings.category_id = categories.id
        WHERE listings.id = ?
    `, [safeId]);
    const updatedListing = updateRow[0];
    const [updatedImages] = await pool.query('SELECT id, image_url, is_primary FROM listing_images WHERE listing_id = ?', [safeId]);
    updatedListing.images = updatedImages;

    return updatedListing;
};

// Admin will go through items  (status: 'active' or 'rejected')
export const updateListingStatusService = async (id, status) => {
    const safeId = requirePositiveInt(id, 'listing id');
    const safeStatus = requireEnum(status, ['active', 'rejected', 'pending'], 'status');

    const [existing] = await pool.query('SELECT * FROM listings WHERE id = ?', [safeId]);
    
    if (existing.length === 0) {
        throw { status: 404, message: 'Listing not found' };
    }

    const query = 'UPDATE listings SET status = ? WHERE id = ?';
    await pool.query(query, [safeStatus, safeId]);
    
    return { message: `Listing status updated to '${safeStatus}' successfully` };
};

// Delete product (Soft delete)
export const deletelistingServices = async (id, requester = null) => {
    const safeId = requirePositiveInt(id, 'listing id');
    const [existing] = await pool.query('SELECT * FROM listings WHERE id = ?', [safeId]);
    
    if (existing.length === 0) {
        throw { status: 404, message: 'Listing not found' };
    }

    // Ownership check: only the listing owner or an admin may delete
    if (requester && requester.role !== 'admin' && Number(existing[0].seller_id) !== Number(requester.id)) {
        throw { status: 403, message: 'You do not have permission to delete this listing.' };
    }
    
    const query = "UPDATE listings SET status = 'rejected' WHERE id = ?";
    await pool.query(query, [safeId]);
    
    return { message: "Listing deleted successfully" };
};