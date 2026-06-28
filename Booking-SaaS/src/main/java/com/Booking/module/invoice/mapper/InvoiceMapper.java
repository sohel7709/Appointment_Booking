package com.Booking.module.invoice.mapper;

import com.Booking.module.invoice.dto.InvoiceResponse;
import com.Booking.module.invoice.entity.Invoice;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface InvoiceMapper {

    InvoiceResponse toResponse(Invoice invoice);
}