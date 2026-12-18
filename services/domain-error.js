// Domain errors do not depend on HTTP or Express.
class DomainError extends Error {
    constructor(kind, message, fields = {}) {
        super(message);
        this.name = 'DomainError';
        this.kind = kind;
        this.fields = fields;
    }
}

module.exports = DomainError;
