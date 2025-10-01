class PropertyCard {
    constructor(property) {
        this.property = property;
    }

    render() {
        const card = document.createElement('div');
        card.className = 'property-card';

        const image = document.createElement('img');
        image.src = this.property.imageUrl;
        image.alt = this.property.title;
        image.loading = 'lazy';

        const content = document.createElement('div');
        content.className = 'property-content';

        const title = document.createElement('div');
        title.className = 'property-title';
        title.textContent = this.property.title;

        const price = document.createElement('div');
        price.className = 'property-price';
        price.textContent = this.property.price;

        const description = document.createElement('div');
        description.className = 'property-description';
        description.innerHTML = this.property.description;

        if (this.property.details) {
            const details = document.createElement('div');
            details.className = 'property-details';
            details.textContent = this.property.details;
            content.appendChild(details);
        }

        const btn = document.createElement('a');
        btn.className = 'details-btn';
        btn.href = this.property.detailsUrl || '#';
        btn.textContent = 'View Details';
        btn.setAttribute('aria-label', `View details for ${this.property.title}`);

        content.appendChild(title);
        content.appendChild(price);
        content.appendChild(description);
        content.appendChild(btn);

        card.appendChild(image);
        card.appendChild(content);

        return card;
    }
}

export default PropertyCard;