import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {RouterModule} from '@angular/router';
import {PortalModule} from '@angular/cdk/portal';
import {FlexLayoutModule} from '@angular/flex-layout';
import {
  MatButtonModule,
  MatCardModule,
  MatGridListModule,
  MatIconModule,
  MatListModule,
  MatMenuModule,
  MatTabsModule
} from '@angular/material';
import {LayoutModule} from '@angular/cdk/layout';

// import {ColorPickerModule} from 'ngx-color-picker';

import {SiegeDashboardComponent} from './siege-dashboard/siege-dashboard.component';
import {NavbarTemplateDirective} from './navbar/navbar-template.directive';
import {ObserveSizeDirective} from './layout/observe-size.directive';
import {SlotContentDirective} from './slots/slot-content.directive';
import {DialogTemplateDirective} from './slots/dialog-template.directive';

// Slot outlets live in CoreModule with the application shell; the content directives here are
// the public API that feature templates use to offer content to those slots.
@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    RouterModule,
    LayoutModule,
    FlexLayoutModule,
    PortalModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatGridListModule,
    MatCardModule,
    MatMenuModule,
    MatTabsModule,
    // ColorPickerModule
  ],
  declarations: [
    SiegeDashboardComponent,
    SlotContentDirective,
    NavbarTemplateDirective,
    DialogTemplateDirective,
    ObserveSizeDirective
  ],
  exports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LayoutModule,
    FlexLayoutModule,
    PortalModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatGridListModule,
    MatCardModule,
    MatMenuModule,
    MatTabsModule,
    SiegeDashboardComponent,
    SlotContentDirective,
    NavbarTemplateDirective,
    DialogTemplateDirective,
    ObserveSizeDirective
  ]
})
export class SharedModule {
}
